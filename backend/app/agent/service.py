import json
import uuid
from typing import Any

from app.agent.graph import agent_graph
from app.db.database import get_connection


def ensure_agent_schema():
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute("""CREATE TABLE IF NOT EXISTS agent_conversations (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36) NOT NULL,
            title VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_agent_user_updated(user_id, updated_at)
        )""")
        cur.execute("""CREATE TABLE IF NOT EXISTS agent_messages (
            id VARCHAR(36) PRIMARY KEY,
            conversation_id VARCHAR(36) NOT NULL,
            role ENUM('user','assistant') NOT NULL,
            content LONGTEXT NOT NULL,
            metadata JSON NULL,
            created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
            INDEX idx_agent_messages_conversation(conversation_id, created_at),
            FOREIGN KEY (conversation_id) REFERENCES agent_conversations(id) ON DELETE CASCADE
        )""")
        # Older versions used second-precision timestamps, which can make the
        # user/assistant order ambiguous when messages are saved in the same second.
        cur.execute("""SELECT DATETIME_PRECISION FROM INFORMATION_SCHEMA.COLUMNS
                       WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='agent_messages' AND COLUMN_NAME='created_at'""")
        precision_row = cur.fetchone()
        if precision_row:
            # This cursor is a normal tuple cursor in mysql-connector; some
            # configurations return dictionaries, so support both explicitly.
            precision = (
                precision_row.get("DATETIME_PRECISION")
                if isinstance(precision_row, dict)
                else precision_row[0]
            )
            if int(precision or 0) < 6:
                cur.execute("ALTER TABLE agent_messages MODIFY created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)")
        conn.commit()
    finally:
        cur.close()
        conn.close()


def _load_messages(conversation_id: str, user_id: str) -> list[dict[str, str]]:
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT id FROM agent_conversations WHERE id=%s AND user_id=%s", (conversation_id, user_id))
        if not cur.fetchone():
            return []
        cur.execute("SELECT role,content,metadata FROM agent_messages WHERE conversation_id=%s ORDER BY created_at ASC, FIELD(role, 'user', 'assistant') ASC", (conversation_id,))
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


def run_agent(user_id: str, user_name: str, message: str, conversation_id: str | None = None) -> dict[str, Any]:
    # A client may send an old, unknown, or another user's conversation ID.
    # Never insert messages until the conversation is confirmed to exist and belong
    # to the authenticated user; otherwise create a fresh conversation.
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        conversation_exists = False
        if conversation_id:
            cur.execute(
                "SELECT id FROM agent_conversations WHERE id=%s AND user_id=%s",
                (conversation_id, user_id),
            )
            conversation_exists = cur.fetchone() is not None

        if not conversation_exists:
            conversation_id = str(uuid.uuid4())
            cur.execute(
                "INSERT INTO agent_conversations (id,user_id,title) VALUES (%s,%s,%s)",
                (conversation_id, user_id, message[:120]),
            )
            conn.commit()
    finally:
        cur.close()
        conn.close()

    history = _load_messages(conversation_id, user_id)
    state = {
        "user_id": user_id,
        "user_name": user_name,
        "conversation_id": conversation_id,
        "message": message,
        "messages": history,
        "language": "en-IN",
        "intent": None,
        "parameters": {},
        "search_results": [],
        "selected_lawyer": None,
        "tool_result": {},
        "navigation": None,
        "requires_confirmation": False,
        "pending_action": None,
        "response": "",
    }

    # Restore the latest useful agent context saved in assistant-message metadata.
    # Search backward so a later navigation/general turn does not erase an earlier
    # lawyer search result or selected lawyer.
    restored_parameters = {}
    restored_results = []
    restored_lawyer = None
    restored_pending_action = None
    pending_action_restored = False
    for item in reversed(history):
        if item.get("role") != "assistant":
            continue
        raw_meta = item.get("metadata")
        try:
            meta = raw_meta if isinstance(raw_meta, dict) else json.loads(raw_meta or "{}")
        except (TypeError, json.JSONDecodeError):
            continue
        if not restored_parameters and isinstance(meta.get("parameters"), dict):
            restored_parameters = {
                key: value for key, value in meta["parameters"].items()
                if value is not None and value != ""
            }
        if not restored_results and isinstance(meta.get("search_results"), list) and meta["search_results"]:
            restored_results = meta["search_results"]
        if restored_lawyer is None and isinstance(meta.get("selected_lawyer"), dict):
            restored_lawyer = meta["selected_lawyer"]
        # Unlike search context, pending actions must use the latest assistant
        # message even when its value is null; otherwise a completed booking could
        # accidentally restore an older confirmation and permit a duplicate.
        if not pending_action_restored and "pending_action" in meta:
            restored_pending_action = meta.get("pending_action") if isinstance(meta.get("pending_action"), dict) else None
            pending_action_restored = True
        if restored_parameters and restored_results and restored_lawyer and restored_pending_action:
            break
    state["parameters"] = restored_parameters
    state["search_results"] = restored_results
    state["selected_lawyer"] = restored_lawyer
    state["pending_action"] = restored_pending_action

    final = agent_graph.invoke(state)

    metadata = {
        "intent": final.get("intent"),
        "router_source": final.get("router_source"),
        "router_error": final.get("router_error") or (final.get("tool_result") or {}).get("router_error") or (final.get("tool_result") or {}).get("error"),
        "parameters": final.get("parameters", {}),
        "navigation": final.get("navigation"),
        "action": final.get("tool_result", {}).get("action"),
        "requires_confirmation": final.get("requires_confirmation", False),
        "search_results": final.get("search_results", [])[:20],
        "selected_lawyer": final.get("selected_lawyer"),
        "pending_action": final.get("pending_action"),
    }

    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute("INSERT INTO agent_messages (id,conversation_id,role,content,metadata) VALUES (%s,%s,'user',%s,NULL)", (str(uuid.uuid4()), conversation_id, message))
        cur.execute("INSERT INTO agent_messages (id,conversation_id,role,content,metadata) VALUES (%s,%s,'assistant',%s,%s)", (str(uuid.uuid4()), conversation_id, final.get("response", ""), json.dumps(metadata, default=str)))
        conn.commit()
    finally:
        cur.close()
        conn.close()

    return {
        "conversation_id": conversation_id,
        "response": final.get("response", ""),
        "intent": final.get("intent"),
        "router_source": final.get("router_source"),
        "router_error": final.get("router_error") or (final.get("tool_result") or {}).get("router_error") or (final.get("tool_result") or {}).get("error"),
        "action": final.get("tool_result", {}).get("action"),
        "navigation": final.get("navigation"),
        "requires_confirmation": final.get("requires_confirmation", False),
        "pending_action": final.get("pending_action"),
        "tool_result": final.get("tool_result", {}),
        "selected_lawyer": final.get("selected_lawyer"),
    }

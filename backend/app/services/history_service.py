import uuid
import json
from app.db.database import get_connection


def save_exchange(user_id: str, query: str, response: str, category: str, cited_chunk_ids: list[str]):
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        INSERT INTO chat_history (id, user_id, query, response, category, cited_chunk_ids)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (str(uuid.uuid4()), user_id, query, response, category, json.dumps(cited_chunk_ids))
    )
    conn.commit()
    cur.close()
    conn.close()


def get_recent_history(user_id: str, category: str, limit: int = 3) -> list[dict]:
    """Used as chat context for the current query — most recent exchanges in this category."""
    conn = get_connection()
    cur = conn.cursor(dictionary=True)

    cur.execute(
        """
        SELECT query, response FROM chat_history
        WHERE user_id = %s AND category = %s
        ORDER BY created_at DESC
        LIMIT %s
        """,
        (user_id, category, limit)
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()

    return list(reversed(rows))  # oldest first, for natural conversation order


def get_full_history(user_id: str, limit: int = 50) -> list[dict]:
    """Used for the history page — all past conversations across categories."""
    conn = get_connection()
    cur = conn.cursor(dictionary=True)

    cur.execute(
        """
        SELECT id, query, response, category, created_at FROM chat_history
        WHERE user_id = %s
        ORDER BY created_at DESC
        LIMIT %s
        """,
        (user_id, limit)
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()

    return rows

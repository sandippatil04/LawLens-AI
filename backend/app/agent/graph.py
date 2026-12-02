import json
import re
from typing import Any
from datetime import datetime, date, timedelta

from langgraph.graph import END, START, StateGraph

from app.agent.prompts import RESPONSE_PROMPT, ROUTER_PROMPT
from app.agent.state import AgentState
from app.agent.tools.lawyers import get_lawyer_details, search_lawyers, get_search_catalog
from app.agent.tools.bookings import create_lawyer_booking
from app.services.generation import _call_gemini_with_retry


def _clean_json(text: str) -> str:
    text = (text or "").strip()
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _context_for_router(state: AgentState) -> dict[str, Any]:
    results = state.get("search_results") or []
    safe_results = []
    for item in results[:10]:
        safe_results.append({
            "id": item.get("id"),
            "full_name": item.get("full_name"),
            "city": item.get("city"),
            "state": item.get("state"),
            "specialization": item.get("specialization"),
            "practice_areas": item.get("practice_areas", []),
            "experience_years": item.get("experience_years"),
            "effective_fee": item.get("effective_fee"),
            "rating": item.get("rating"),
            "languages": item.get("languages", []),
        })
    return {
        "active_search_filters": state.get("parameters") or {},
        "recent_search_results": safe_results,
        "selected_lawyer": state.get("selected_lawyer"),
        "pending_action": state.get("pending_action"),
    }


def _router_call(state: AgentState) -> dict[str, Any]:
    history = state.get("messages", [])[-12:]
    history_text = "\n".join(
        f"{m.get('role', 'unknown')}: {m.get('content', '')}"
        for m in history
    )
    # Fetch the real category/location vocabulary from the active database for
    # every interpretation. Gemini should map natural language to these values,
    # not rely on a hardcoded list of synonyms or guess nonexistent categories.
    try:
        search_catalog = get_search_catalog()
    except Exception:
        search_catalog = {"specializations": [], "practice_areas": [], "cities": [], "states": [], "countries": []}

    prompt = (
        f"{ROUTER_PROMPT}\n\nLIVE DATABASE SEARCH CATALOG (authoritative; values come from MySQL):\n"
        f"{json.dumps(search_catalog, ensure_ascii=False)}"
        f"\nUse only categories/locations supported by this catalog. If the country list is empty, country-level filtering is not supported by the current schema; do not guess cities based on country. "
        f"Match synonyms to the closest relevant existing category, and do not add a category when the user did not request one."
        f"\n\nSAVED CONTEXT:\n"
        f"{json.dumps(_context_for_router(state), default=str, ensure_ascii=False)}"
        f"\n\nRECENT CONVERSATION:\n{history_text}"
        f"\n\nLATEST USER MESSAGE:\n{state.get('message', '')}"
    )
    response = _call_gemini_with_retry(prompt)
    parsed = json.loads(_clean_json(getattr(response, "text", "") or ""))
    allowed_intents = {"lawyer_search", "lawyer_details", "booking", "booking_confirm", "booking_cancel", "general", "unknown"}
    if not isinstance(parsed, dict) or parsed.get("intent") not in allowed_intents:
        raise ValueError("Gemini returned an unsupported lawyer-agent intent")

    raw_params = parsed.get("parameters")
    if not isinstance(raw_params, dict):
        raw_params = {}
    allowed_fields = {
        "city", "cities", "state", "specialization", "max_fee", "min_experience",
        "language", "lawyer_index", "lawyer_id", "all_verified", "booking_date",
        "start_time", "end_time", "consultation_type", "service_id", "notes",
    }
    params = {key: value for key, value in raw_params.items() if key in allowed_fields}

    cities = params.get("cities")
    if isinstance(cities, str):
        cities = [part.strip() for part in re.split(r"[,;]", cities) if part.strip()]
    elif not isinstance(cities, list):
        cities = []
    params["cities"] = [str(city).strip() for city in cities if str(city).strip()]

    # Only accept a lawyer ID if it is present in the actual saved results.
    known_ids = {str(item.get("id")) for item in (state.get("search_results") or []) if item.get("id") is not None}
    if params.get("lawyer_id") is not None and str(params["lawyer_id"]) not in known_ids:
        params["lawyer_id"] = None

    for field in ("max_fee", "min_experience", "lawyer_index"):
        value = params.get(field)
        if value is not None:
            try:
                params[field] = float(value) if field == "max_fee" else int(value)
            except (TypeError, ValueError):
                params[field] = None
    if params.get("max_fee") is not None and params["max_fee"] < 0:
        params["max_fee"] = None
    if params.get("min_experience") is not None and params["min_experience"] < 0:
        params["min_experience"] = None
    if params.get("lawyer_index") is not None and params["lawyer_index"] < 0:
        params["lawyer_index"] = None
    params["all_verified"] = params.get("all_verified") is True

    intent = parsed["intent"]
    previous = dict(state.get("parameters") or {})
    if intent in {"lawyer_search", "lawyer_details"}:
        merged = dict(previous)
        # LLM nulls mean “not mentioned”; preserve existing filters unless a new
        # explicit location or filter is supplied.
        for key, value in params.items():
            if key in {"cities", "all_verified"}:
                continue
            if value is not None and value != "":
                merged[key] = value

        new_state = params.get("state")
        new_city = params.get("city")
        new_cities = params.get("cities") or []
        if new_state:
            merged["state"] = new_state
            merged["city"] = None
            merged["cities"] = []
            # A fresh location-only request should not inherit a stale category
            # from an unrelated earlier search.
            if params.get("specialization") in (None, ""):
                merged["specialization"] = None
        elif new_city or new_cities:
            merged["state"] = None
            merged["city"] = new_city or new_cities[0]
            merged["cities"] = new_cities or [new_city]
            if params.get("specialization") in (None, ""):
                merged["specialization"] = None

        if params.get("all_verified"):
            merged["all_verified"] = True
            merged["city"] = None
            merged["cities"] = []
            merged["state"] = None
        elif new_state or new_city or new_cities:
            merged["all_verified"] = False

        if intent == "lawyer_search":
            merged["lawyer_index"] = None
            merged["lawyer_id"] = None
        else:
            if params.get("lawyer_index") is not None:
                merged["lawyer_index"] = params["lawyer_index"]
            if params.get("lawyer_id") is not None:
                merged["lawyer_id"] = params["lawyer_id"]
        params = merged

    return {"intent": intent, "parameters": params, "router_source": "gemini"}


def understand_node(state: AgentState) -> AgentState:
    try:
        state.update(_router_call(state))
    except Exception as exc:
        # No phrase-rule router: fail transparently instead of guessing intent.
        state["intent"] = "unknown"
        state["parameters"] = state.get("parameters") or {}
        state["router_source"] = "error"
        state["router_error"] = str(exc)
        state["tool_result"] = {"type": "router_error", "error": str(exc)}
    return state


def _valid_booking_time(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        datetime.strptime(value, "%H:%M")
        return True
    except ValueError:
        return False


def execute_node(state: AgentState) -> AgentState:
    intent = state.get("intent")
    params = state.get("parameters") or {}

    if intent == "lawyer_search":
        if not params.get("city") and not params.get("cities") and not params.get("state") and not params.get("all_verified"):
            state["tool_result"] = {"type": "clarification", "reason": "location_required", "message": "I can find verified lawyers for you. Which city or state should I search in?"}
            return state
        result = search_lawyers(city=params.get("city"), cities=params.get("cities"), state=params.get("state"),
            specialization=params.get("specialization"), max_fee=params.get("max_fee"), language=params.get("language"),
            min_experience=params.get("min_experience"))
        state["tool_result"] = result
        state["search_results"] = result.get("items", [])
        state["selected_lawyer"] = None
        state["pending_action"] = None
        state["requires_confirmation"] = False
        return state

    if intent == "lawyer_details":
        result = get_lawyer_details(lawyer_id=params.get("lawyer_id"), lawyer_index=params.get("lawyer_index"), previous_results=state.get("search_results") or [])
        state["tool_result"] = result
        if result.get("found"):
            state["selected_lawyer"] = result.get("lawyer")
        return state

    if intent == "booking_cancel":
        state["pending_action"] = None
        state["requires_confirmation"] = False
        state["tool_result"] = {"type": "booking_cancelled", "message": "The unsubmitted booking draft has been cancelled. No booking was created."}
        return state

    if intent == "booking_confirm":
        pending = state.get("pending_action") or {}
        draft = pending.get("parameters") or {}
        if pending.get("type") != "booking_confirmation":
            state["tool_result"] = {"type": "booking_no_confirmation", "message": "There is no complete booking awaiting confirmation. Please tell me which lawyer and consultation time you want."}
            state["requires_confirmation"] = False
            return state
        required = [draft.get("lawyer_id"), draft.get("booking_date"), draft.get("start_time"), draft.get("end_time"), draft.get("consultation_type")]
        if any(not value for value in required):
            state["tool_result"] = {"type": "booking_error", "message": "The booking details are incomplete. Please provide the missing details again."}
            state["requires_confirmation"] = False
            return state
        result = create_lawyer_booking(user_id=state.get("user_id", ""), lawyer_id=str(draft["lawyer_id"]),
            booking_date=str(draft["booking_date"]), start_time=str(draft["start_time"]), end_time=str(draft["end_time"]),
            consultation_type=str(draft["consultation_type"]), service_id=draft.get("service_id"), notes=draft.get("notes"))
        state["tool_result"] = result
        state["requires_confirmation"] = False
        state["pending_action"] = None
        return state

    if intent == "booking":
        previous_pending = state.get("pending_action") or {}
        draft = dict(previous_pending.get("parameters") or {}) if previous_pending.get("type") in {"booking_draft", "booking_confirmation"} else {}
        # The LLM's null values mean the user did not change those fields.
        for key in ("booking_date", "start_time", "end_time", "consultation_type", "service_id", "notes", "lawyer_id", "lawyer_index"):
            if params.get(key) is not None and params.get(key) != "":
                draft[key] = params[key]

        known_results = state.get("search_results") or []
        chosen_id = draft.get("lawyer_id")
        if not chosen_id and draft.get("lawyer_index") is not None:
            try:
                idx = int(draft["lawyer_index"])
                if 0 <= idx < len(known_results): chosen_id = known_results[idx].get("id")
            except (TypeError, ValueError):
                chosen_id = None
        selected = state.get("selected_lawyer") or {}
        if not chosen_id and selected.get("id"):
            chosen_id = selected.get("id")
        known_ids = {str(x.get("id")) for x in known_results if x.get("id") is not None}
        if chosen_id and known_ids and str(chosen_id) not in known_ids and str(chosen_id) != str(selected.get("id")):
            chosen_id = None
        if not chosen_id:
            state["pending_action"] = {"type": "booking_draft", "parameters": draft}
            state["tool_result"] = {"type": "booking_missing_lawyer", "message": "Please first choose a lawyer from your search results. You can say the lawyer's result number or ask me to find lawyers."}
            state["requires_confirmation"] = False
            return state

        # Fetch real details and active services for the selected verified lawyer.
        details = get_lawyer_details(lawyer_id=str(chosen_id), previous_results=known_results)
        if not details.get("found"):
            state["tool_result"] = {"type": "booking_error", "message": "I could not verify that lawyer from the current results. Please search and select the lawyer again."}
            state["pending_action"] = None
            return state
        lawyer = details.get("lawyer") or {}
        draft["lawyer_id"] = str(chosen_id)
        draft["lawyer_name"] = lawyer.get("full_name")
        services = [x for x in (lawyer.get("services") or []) if x.get("is_active")]
        if draft.get("service_id"):
            match = next((x for x in services if str(x.get("id")) == str(draft["service_id"])), None)
            if not match:
                draft["service_id"] = None
        if draft.get("service_id"):
            service = next((x for x in services if str(x.get("id")) == str(draft["service_id"])), None)
            if service and draft.get("start_time") and not draft.get("end_time"):
                try:
                    start = datetime.strptime(draft["start_time"], "%H:%M")
                    duration = int(service.get("duration_minutes") or 0)
                    if duration > 0: draft["end_time"] = (start.replace(year=2000, month=1, day=1) + timedelta(minutes=duration)).strftime("%H:%M")
                except (ValueError, TypeError):
                    pass
        missing = []
        if not draft.get("booking_date"): missing.append("consultation date (YYYY-MM-DD)")
        if not _valid_booking_time(draft.get("start_time")): missing.append("start time (HH:MM)")
        if not _valid_booking_time(draft.get("end_time")): missing.append("end time (HH:MM)")
        if not draft.get("consultation_type"): missing.append("consultation type: video, audio, or in-person")
        if draft.get("consultation_type") not in {None, "video", "audio", "in_person"}:
            draft["consultation_type"] = None
            missing.append("consultation type: video, audio, or in-person")
        try:
            if draft.get("booking_date"):
                booking_day = datetime.strptime(str(draft["booking_date"]), "%Y-%m-%d").date()
                if booking_day < date.today():
                    state["pending_action"] = {"type": "booking_draft", "parameters": draft}
                    state["tool_result"] = {"type": "booking_invalid_date", "message": "That date is in the past. Please choose a future date."}
                    state["requires_confirmation"] = False
                    return state
        except ValueError:
            missing.append("a valid future date in YYYY-MM-DD format")
        if _valid_booking_time(draft.get("start_time")) and _valid_booking_time(draft.get("end_time")) and draft["start_time"] >= draft["end_time"]:
            state["pending_action"] = {"type": "booking_draft", "parameters": draft}
            state["tool_result"] = {"type": "booking_invalid_time", "message": "The end time must be after the start time. What end time should I use?"}
            state["requires_confirmation"] = False
            return state
        if missing:
            state["pending_action"] = {"type": "booking_draft", "parameters": draft}
            state["tool_result"] = {"type": "booking_missing_details", "missing": missing, "lawyer_name": lawyer.get("full_name"), "message": "I need a few details before I can prepare the booking."}
            state["requires_confirmation"] = False
            return state

        fee = None
        if draft.get("service_id"):
            service = next((x for x in services if str(x.get("id")) == str(draft["service_id"])), None)
            if service and service.get("price") is not None: fee = float(service["price"])
        if fee is None and lawyer.get("consultation_fee") is not None:
            fee = float(lawyer["consultation_fee"])
        draft["fee"] = fee
        state["selected_lawyer"] = lawyer
        state["pending_action"] = {"type": "booking_confirmation", "parameters": draft}
        state["requires_confirmation"] = True
        state["tool_result"] = {"type": "booking_confirmation", "lawyer_name": lawyer.get("full_name"),
            "booking_date": draft.get("booking_date"), "start_time": draft.get("start_time"), "end_time": draft.get("end_time"),
            "consultation_type": draft.get("consultation_type"), "fee": fee, "message": "Please explicitly confirm this booking summary. No booking has been created yet."}
        return state

    if intent == "general":
        state["tool_result"] = {"type": "general", "message": "Answer naturally using current lawyer-search context. This focused agent supports lawyer finding, lawyer details, and consultation booking."}
        return state

    if (state.get("tool_result") or {}).get("type") != "router_error":
        state["tool_result"] = {"type": "unknown", "message": "Ask a short clarifying question about lawyer search or consultation booking."}
    return state


def respond_node(state: AgentState) -> AgentState:
    result = state.get("tool_result") or {}
    if result.get("type") == "clarification":
        state["response"] = result.get("message", "Which city or state should I search in?")
        return state
    if result.get("type") == "router_error":
        state["response"] = "I'm having trouble understanding that request right now. Please try again in a moment."
        return state
    if result.get("type") in {"booking_missing_lawyer", "booking_missing_details", "booking_invalid_date", "booking_invalid_time", "booking_error", "booking_conflict", "booking_no_confirmation", "booking_cancelled"}:
        missing = result.get("missing") or []
        if result.get("type") == "booking_missing_details" and missing:
            state["response"] = "To book with " + str(result.get("lawyer_name") or "that lawyer") + ", I still need: " + ", ".join(missing) + "."
        else:
            state["response"] = result.get("message", "I need a little more information to continue.")
        return state
    if result.get("type") == "booking_confirmation":
        fee_text = f", fee ₹{result['fee']:.0f}" if result.get("fee") is not None else ""
        state["response"] = (f"Please confirm: consultation with {result.get('lawyer_name')} on {result.get('booking_date')} "
            f"from {result.get('start_time')} to {result.get('end_time')}, type {result.get('consultation_type')}{fee_text}. "
            "No booking has been created yet. Should I confirm this booking request?")
        return state
    if result.get("type") == "booking_created":
        status_text = "confirmed" if result.get("status") == "confirmed" else "submitted and is awaiting the lawyer's confirmation"
        state["response"] = f"Your consultation request with {result.get('lawyer_name')} for {result.get('booking_date')} from {result.get('start_time')} to {result.get('end_time')} was created successfully and {status_text}. Your booking reference is {result.get('booking_id')}. Payment has not been taken by this action."
        return state

    history = state.get("messages", [])[-8:]
    history_text = "\n".join(f"{m.get('role', 'unknown')}: {m.get('content', '')}" for m in history)
    prompt = (
        f"{RESPONSE_PROMPT}\n\nRECENT CONVERSATION:\n{history_text}"
        f"\n\nUSER MESSAGE:\n{state.get('message', '')}"
        f"\n\nTOOL RESULT:\n{json.dumps(result, default=str, ensure_ascii=False)}"
    )
    try:
        response = _call_gemini_with_retry(prompt)
        state["response"] = (getattr(response, "text", "") or "").strip() or _fallback_response(state)
    except Exception:
        state["response"] = _fallback_response(state)
    return state


def _fallback_response(state: AgentState) -> str:
    result = state.get("tool_result") or {}
    result_type = result.get("type")
    if result_type == "lawyer_search":
        items = result.get("items") or []
        if not items:
            return "I couldn't find verified lawyers matching those filters. Would you like to try another city, specialization, or budget?"
        details = []
        for item in items[:3]:
            parts = [str(item.get("full_name") or "Verified lawyer")]
            if item.get("specialization"):
                parts.append(str(item["specialization"]))
            area = ", ".join(str(x) for x in (item.get("city"), item.get("state")) if x)
            if area:
                parts.append(area)
            if item.get("experience_years") is not None:
                parts.append(f"{item['experience_years']} years' experience")
            if item.get("effective_fee") is not None:
                parts.append(f"consultation fee ₹{item['effective_fee']}")
            details.append(", ".join(parts))
        return f"I found {len(items)} verified lawyers. " + ". ".join(details) + ". Would you like details about one of them or different search filters?"
    if result_type == "lawyer_details":
        lawyer = result.get("lawyer") or {}
        if not result.get("found"):
            return result.get("reason") or "I couldn't identify that lawyer from the current search results. Please search first or tell me which result you mean."
        parts = [str(lawyer.get("full_name") or "This lawyer")]
        if lawyer.get("specialization"):
            parts.append(f"specialization: {lawyer['specialization']}")
        if lawyer.get("city") or lawyer.get("state"):
            parts.append("location: " + ", ".join(str(x) for x in (lawyer.get("city"), lawyer.get("state")) if x))
        if lawyer.get("experience_years") is not None:
            parts.append(f"experience: {lawyer['experience_years']} years")
        if lawyer.get("consultation_fee") is not None:
            parts.append(f"consultation fee: ₹{lawyer['consultation_fee']}")
        return "; ".join(parts) + "."
    if result_type == "booking_confirmation":
        return f"Please confirm the consultation with {result.get('lawyer_name')} on {result.get('booking_date')} from {result.get('start_time')} to {result.get('end_time')}, type {result.get('consultation_type')}. No booking has been created yet. Should I submit this booking request?"
    if result_type == "booking_created":
        status = "confirmed" if result.get("status") == "confirmed" else "submitted and awaiting lawyer confirmation"
        return f"Your booking request was created and is {status}. Reference: {result.get('booking_id')}. Payment has not been taken."
    if result_type == "general":
        return "Hi! I can help you find verified lawyers, narrow results by location, practice area, budget, experience, or language, and explain a lawyer's details. What kind of lawyer are you looking for?"
    if result_type == "unknown":
        return "I can help find a lawyer. What city or state and type of legal issue should I search for?"
    return "I couldn't complete that request. Please try again."


def build_graph():
    graph = StateGraph(AgentState)
    graph.add_node("understand", understand_node)
    graph.add_node("execute", execute_node)
    graph.add_node("respond", respond_node)
    graph.add_edge(START, "understand")
    graph.add_edge("understand", "execute")
    graph.add_edge("execute", "respond")
    graph.add_edge("respond", END)
    return graph.compile()


agent_graph = build_graph()

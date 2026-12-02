from typing import Any, Optional, TypedDict


class AgentState(TypedDict, total=False):
    user_id: str
    user_name: str
    conversation_id: str
    message: str
    messages: list[dict[str, str]]
    language: str
    intent: Optional[str]
    parameters: dict[str, Any]
    search_results: list[dict[str, Any]]
    selected_lawyer: Optional[dict[str, Any]]
    tool_result: dict[str, Any]
    navigation: Optional[str]
    requires_confirmation: bool
    pending_action: Optional[dict[str, Any]]
    router_source: str
    router_error: str
    response: str
    router_source: str
    router_error: str

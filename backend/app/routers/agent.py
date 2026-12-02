from typing import Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends

from app.agent.service import ensure_agent_schema, run_agent
from app.dependencies.auth import get_current_user

router = APIRouter()


class AgentRequest(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
    conversation_id: Optional[str] = None


@router.post("/agent")
def agent(request: AgentRequest, current_user: dict = Depends(get_current_user)):
    ensure_agent_schema()
    return run_agent(
        user_id=current_user["user_id"],
        user_name=current_user.get("name", ""),
        message=request.message.strip(),
        conversation_id=request.conversation_id,
    )

from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict


class DashboardStats(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    priority_breakdown: Dict[str, int]
    department_breakdown: Dict[str, int]
    recent_tickets: list


class StatusUpdate(BaseModel):
    status: str  # open, in_progress, resolved


class NoteCreate(BaseModel):
    content: str


class NoteResponse(BaseModel):
    id: int
    ticket_id: int
    author_id: int
    author_name: Optional[str] = None
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


class RoleUpdate(BaseModel):
    role: str  # user, admin

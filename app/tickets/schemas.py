from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class TicketCreate(BaseModel):
    subject: str
    description: str
    priority: str  # low, medium, high, critical
    department: str  # it, hr, finance, operations, marketing


class TicketResponse(BaseModel):
    id: int
    subject: str
    description: str
    priority: str
    department: str
    status: str
    submitted_by: int
    submitter_name: Optional[str] = None
    submitter_email: Optional[str] = None
    assigned_to: Optional[int] = None
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TicketListResponse(BaseModel):
    tickets: List[TicketResponse]
    total: int

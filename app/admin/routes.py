from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.db.database import get_db
from app.db.models import User
from app.auth.dependencies import require_admin
from app.auth.schemas import UserResponse
from app.tickets.schemas import TicketResponse, TicketListResponse
from app.tickets.routes import _ticket_to_response
from app.admin.schemas import DashboardStats, StatusUpdate, NoteCreate, NoteResponse, RoleUpdate
from app.admin.service import (
    get_dashboard_stats,
    get_all_tickets,
    claim_ticket,
    update_ticket_status,
    add_resolution_note,
    get_ticket_notes,
    get_all_users,
    update_user_role,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard", response_model=DashboardStats)
def dashboard(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Get dashboard KPIs and statistics."""
    return get_dashboard_stats(db)


@router.get("/tickets", response_model=TicketListResponse)
def list_all_tickets(
    status_filter: Optional[str] = Query(None, alias="status"),
    priority_filter: Optional[str] = Query(None, alias="priority"),
    department_filter: Optional[str] = Query(None, alias="department"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """List all tickets with optional filters (admin only)."""
    tickets = get_all_tickets(db, status_filter, priority_filter, department_filter)
    return TicketListResponse(
        tickets=[_ticket_to_response(t) for t in tickets],
        total=len(tickets),
    )


@router.patch("/tickets/{ticket_id}/claim", response_model=TicketResponse)
def claim(
    ticket_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Claim an unassigned ticket."""
    ticket = claim_ticket(db, ticket_id, admin.id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return _ticket_to_response(ticket)


@router.patch("/tickets/{ticket_id}/status", response_model=TicketResponse)
def update_status(
    ticket_id: int,
    data: StatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Update ticket status (Open, In Progress, Resolved)."""
    ticket = update_ticket_status(db, ticket_id, data.status)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return _ticket_to_response(ticket)


@router.post("/tickets/{ticket_id}/notes", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    ticket_id: int,
    data: NoteCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Add an internal resolution note to a ticket."""
    note = add_resolution_note(db, ticket_id, admin.id, data.content)
    if not note:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return NoteResponse(
        id=note.id,
        ticket_id=note.ticket_id,
        author_id=note.author_id,
        author_name=note.author.full_name if note.author else None,
        content=note.content,
        created_at=note.created_at,
    )


@router.get("/tickets/{ticket_id}/notes")
def list_notes(
    ticket_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Get all resolution notes for a ticket."""
    notes = get_ticket_notes(db, ticket_id)
    return [
        NoteResponse(
            id=n.id,
            ticket_id=n.ticket_id,
            author_id=n.author_id,
            author_name=n.author.full_name if n.author else None,
            content=n.content,
            created_at=n.created_at,
        )
        for n in notes
    ]


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """List all registered users."""
    users = get_all_users(db)
    return [
        UserResponse(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            role=u.role.value,
            is_active=u.is_active,
            created_at=u.created_at,
        )
        for u in users
    ]


@router.patch("/users/{user_id}/role")
def change_role(
    user_id: int,
    data: RoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Change a user's role (admin only)."""
    user = update_user_role(db, user_id, data.role)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.value,
        is_active=user.is_active,
        created_at=user.created_at,
    )

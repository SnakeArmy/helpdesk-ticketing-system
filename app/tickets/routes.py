from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.db.database import get_db
from app.db.models import User
from app.auth.dependencies import get_current_user
from app.tickets.schemas import TicketCreate, TicketResponse, TicketListResponse
from app.tickets.service import create_ticket, get_user_tickets, get_ticket_by_id

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])


def _ticket_to_response(ticket) -> TicketResponse:
    return TicketResponse(
        id=ticket.id,
        subject=ticket.subject,
        description=ticket.description,
        priority=ticket.priority.value if hasattr(ticket.priority, 'value') else ticket.priority,
        department=ticket.department.value if hasattr(ticket.department, 'value') else ticket.department,
        status=ticket.status.value if hasattr(ticket.status, 'value') else ticket.status,
        submitted_by=ticket.submitted_by,
        submitter_name=ticket.submitter.full_name if ticket.submitter else None,
        submitter_email=ticket.submitter.email if ticket.submitter else None,
        assigned_to=ticket.assigned_to,
        assignee_name=ticket.assignee.full_name if ticket.assignee else None,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
    )


@router.post("", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
def submit_ticket(
    data: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit a new IT support ticket."""
    try:
        ticket = create_ticket(
            db, current_user.id, data.subject, data.description, data.priority, data.department
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    return _ticket_to_response(ticket)


@router.get("", response_model=TicketListResponse)
def list_my_tickets(
    status_filter: Optional[str] = Query(None, alias="status"),
    priority_filter: Optional[str] = Query(None, alias="priority"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List the current user's tickets with optional filters."""
    tickets = get_user_tickets(db, current_user.id, status_filter, priority_filter)
    return TicketListResponse(
        tickets=[_ticket_to_response(t) for t in tickets],
        total=len(tickets),
    )


@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific ticket by ID (user can only see own tickets)."""
    ticket = get_ticket_by_id(db, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    # Users can only see their own tickets; admins can see all
    if current_user.role.value != "admin" and ticket.submitted_by != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return _ticket_to_response(ticket)

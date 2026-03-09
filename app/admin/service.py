from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.models import (
    Ticket, User, ResolutionNote,
    StatusEnum, PriorityEnum, DepartmentEnum, RoleEnum,
)


def get_dashboard_stats(db: Session) -> dict:
    """Aggregate ticket statistics for the admin dashboard."""
    total = db.query(func.count(Ticket.id)).scalar()
    open_count = db.query(func.count(Ticket.id)).filter(Ticket.status == StatusEnum.open).scalar()
    in_progress = db.query(func.count(Ticket.id)).filter(Ticket.status == StatusEnum.in_progress).scalar()
    resolved = db.query(func.count(Ticket.id)).filter(Ticket.status == StatusEnum.resolved).scalar()

    # Priority breakdown
    priority_breakdown = {}
    for p in PriorityEnum:
        count = db.query(func.count(Ticket.id)).filter(Ticket.priority == p).scalar()
        priority_breakdown[p.value] = count

    # Department breakdown
    department_breakdown = {}
    for d in DepartmentEnum:
        count = db.query(func.count(Ticket.id)).filter(Ticket.department == d).scalar()
        department_breakdown[d.value] = count

    # Recent tickets (last 10)
    recent = db.query(Ticket).order_by(Ticket.created_at.desc()).limit(10).all()
    recent_list = []
    for t in recent:
        recent_list.append({
            "id": t.id,
            "subject": t.subject,
            "priority": t.priority.value,
            "department": t.department.value,
            "status": t.status.value,
            "submitter_name": t.submitter.full_name if t.submitter else None,
            "created_at": t.created_at.isoformat(),
        })

    return {
        "total_tickets": total,
        "open_tickets": open_count,
        "in_progress_tickets": in_progress,
        "resolved_tickets": resolved,
        "priority_breakdown": priority_breakdown,
        "department_breakdown": department_breakdown,
        "recent_tickets": recent_list,
    }


def get_all_tickets(
    db: Session,
    status_filter: Optional[str] = None,
    priority_filter: Optional[str] = None,
    department_filter: Optional[str] = None,
) -> List[Ticket]:
    """Retrieve all tickets with optional filters."""
    query = db.query(Ticket)
    if status_filter:
        query = query.filter(Ticket.status == StatusEnum(status_filter))
    if priority_filter:
        query = query.filter(Ticket.priority == PriorityEnum(priority_filter))
    if department_filter:
        query = query.filter(Ticket.department == DepartmentEnum(department_filter))
    return query.order_by(Ticket.created_at.desc()).all()


def claim_ticket(db: Session, ticket_id: int, admin_id: int) -> Optional[Ticket]:
    """Assign a ticket to the claiming admin."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        return None
    ticket.assigned_to = admin_id
    if ticket.status == StatusEnum.open:
        ticket.status = StatusEnum.in_progress
    db.commit()
    db.refresh(ticket)
    return ticket


def update_ticket_status(db: Session, ticket_id: int, new_status: str) -> Optional[Ticket]:
    """Update the status of a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        return None
    ticket.status = StatusEnum(new_status)
    db.commit()
    db.refresh(ticket)
    return ticket


def add_resolution_note(db: Session, ticket_id: int, admin_id: int, content: str) -> Optional[ResolutionNote]:
    """Add an internal resolution note to a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        return None
    note = ResolutionNote(
        ticket_id=ticket_id,
        author_id=admin_id,
        content=content,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


def get_ticket_notes(db: Session, ticket_id: int) -> List[ResolutionNote]:
    """Get all resolution notes for a ticket."""
    return (
        db.query(ResolutionNote)
        .filter(ResolutionNote.ticket_id == ticket_id)
        .order_by(ResolutionNote.created_at.asc())
        .all()
    )


def get_all_users(db: Session) -> List[User]:
    """Get all registered users."""
    return db.query(User).order_by(User.created_at.desc()).all()


def update_user_role(db: Session, user_id: int, new_role: str) -> Optional[User]:
    """Change a user's role."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None
    user.role = RoleEnum(new_role)
    db.commit()
    db.refresh(user)
    return user

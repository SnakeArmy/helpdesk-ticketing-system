from typing import Optional, List
from sqlalchemy.orm import Session
from app.db.models import Ticket, PriorityEnum, DepartmentEnum, StatusEnum


def _to_priority(val: str) -> PriorityEnum:
    return PriorityEnum(val.lower())


def _to_department(val: str) -> DepartmentEnum:
    return DepartmentEnum(val.lower())


def create_ticket(
    db: Session, user_id: int, subject: str, description: str, priority: str, department: str
) -> Ticket:
    ticket = Ticket(
        subject=subject,
        description=description,
        priority=_to_priority(priority),
        department=_to_department(department),
        status=StatusEnum.open,
        submitted_by=user_id,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


def get_user_tickets(
    db: Session,
    user_id: int,
    status_filter: Optional[str] = None,
    priority_filter: Optional[str] = None,
) -> List[Ticket]:
    query = db.query(Ticket).filter(Ticket.submitted_by == user_id)
    if status_filter:
        query = query.filter(Ticket.status == StatusEnum(status_filter))
    if priority_filter:
        query = query.filter(Ticket.priority == PriorityEnum(priority_filter))
    return query.order_by(Ticket.created_at.desc()).all()


def get_ticket_by_id(db: Session, ticket_id: int) -> Optional[Ticket]:
    return db.query(Ticket).filter(Ticket.id == ticket_id).first()

import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from app.db.database import Base


# ─── Enums ────────────────────────────────────────────────────────────────────

class RoleEnum(str, enum.Enum):
    user = "user"
    admin = "admin"


class PriorityEnum(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class StatusEnum(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"


class DepartmentEnum(str, enum.Enum):
    it = "it"
    hr = "hr"
    finance = "finance"
    operations = "operations"
    marketing = "marketing"


# ─── Models ───────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(SAEnum(RoleEnum), default=RoleEnum.user, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    submitted_tickets = relationship(
        "Ticket", back_populates="submitter", foreign_keys="Ticket.submitted_by"
    )
    assigned_tickets = relationship(
        "Ticket", back_populates="assignee", foreign_keys="Ticket.assigned_to"
    )
    notes = relationship("ResolutionNote", back_populates="author")


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String(500), nullable=False)
    description = Column(Text, nullable=False)
    priority = Column(SAEnum(PriorityEnum), nullable=False)
    department = Column(SAEnum(DepartmentEnum), nullable=False)
    status = Column(SAEnum(StatusEnum), default=StatusEnum.open, nullable=False)

    submitted_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    submitter = relationship("User", back_populates="submitted_tickets", foreign_keys=[submitted_by])
    assignee = relationship("User", back_populates="assigned_tickets", foreign_keys=[assigned_to])
    resolution_notes = relationship("ResolutionNote", back_populates="ticket", order_by="ResolutionNote.created_at")


class ResolutionNote(Base):
    __tablename__ = "resolution_notes"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    ticket = relationship("Ticket", back_populates="resolution_notes")
    author = relationship("User", back_populates="notes")

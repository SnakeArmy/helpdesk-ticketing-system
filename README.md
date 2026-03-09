# 🎫 Helpdesk Ticketing System

A modern, full-stack IT Helpdesk Ticketing System with role-based access control, real-time dashboards, and streamlined ticket lifecycle management. Built for internal IT departments to efficiently triage, track, and resolve support requests.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Features](#features)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Configuration](#configuration)
- [License](#license)

---

## Overview

This system provides two distinct experiences based on role:

| Role | Capabilities |
|------|-------------|
| **User** | Submit tickets, categorize by priority & department, track status, view personal ticket history |
| **Admin** | View dashboard with KPIs, claim/assign tickets, update status, leave internal resolution notes, manage users |

### Ticket Lifecycle

```
┌──────────┐      ┌──────────────┐      ┌──────────────┐
│   Open   │ ──▶  │ In Progress  │ ──▶  │   Resolved   │
└──────────┘      └──────────────┘      └──────────────┘
   (User            (Admin claims         (Admin marks
   submits)          & begins work)        as resolved)
```

---

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Vanilla HTML, CSS, JavaScript | Zero build tooling, fast iteration, no framework overhead |
| **Backend** | Python 3.11+ / FastAPI | Async performance, auto-generated OpenAPI docs, Pydantic validation |
| **Database** | SQLite (dev) / PostgreSQL (prod) | SQLite for zero-config local dev; Postgres for production scale |
| **ORM** | SQLAlchemy 2.0 | Mature, flexible, supports async and multiple DB backends |
| **Auth** | JWT (JSON Web Tokens) | Stateless, scalable, industry standard for SPAs |
| **Password Hashing** | bcrypt via `passlib` | Industry-standard slow hashing for credential security |
| **Migrations** | Alembic | Version-controlled schema migrations tied to SQLAlchemy models |
| **Server** | Uvicorn | ASGI server optimized for FastAPI |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Browser (Client)                  │
│  ┌───────────┐  ┌───────────┐  ┌────────────────┐  │
│  │  Login /   │  │  Ticket   │  │ Admin Dashboard│  │
│  │  Register  │  │  Submission│  │  & Management  │  │
│  └─────┬─────┘  └─────┬─────┘  └───────┬────────┘  │
└────────┼──────────────┼────────────────┼────────────┘
         │              │                │
         ▼              ▼                ▼
┌─────────────────────────────────────────────────────┐
│              FastAPI Backend (REST API)              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │  Auth    │ │ Tickets  │ │  Admin   │            │
│  │  Routes  │ │  Routes  │ │  Routes  │            │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘            │
│       │             │            │                   │
│  ┌────▼─────────────▼────────────▼─────┐            │
│  │         Service Layer               │            │
│  │  (Business Logic & Validation)      │            │
│  └────────────────┬────────────────────┘            │
│                   │                                  │
│  ┌────────────────▼────────────────────┐            │
│  │       SQLAlchemy ORM Models         │            │
│  └────────────────┬────────────────────┘            │
└───────────────────┼─────────────────────────────────┘
                    │
          ┌─────────▼─────────┐
          │   SQLite / Postgres│
          │   Database         │
          └────────────────────┘
```

---

## Features

### 🔐 Authentication & Authorization
- User registration with email and password
- Secure login with JWT access tokens
- Role-based access control (RBAC): `user` and `admin` roles
- Protected API routes with role-checking middleware
- Password hashing with bcrypt
- Token refresh mechanism

### 📝 Ticket Management (User)
- Submit new IT support tickets with:
  - **Subject** — brief title of the issue
  - **Description** — detailed explanation
  - **Priority** — `Low`, `Medium`, `High`, `Critical`
  - **Department** — e.g., `IT`, `HR`, `Finance`, `Operations`, `Marketing`
- View personal ticket history with status indicators
- Filter and search own tickets by status, priority, or date
- Receive visual status updates on submitted tickets

### 📊 Admin Dashboard
- **KPI Cards**: Total tickets, open, in-progress, resolved counts
- **Charts**: Tickets by priority distribution, tickets over time trend
- **Recent activity feed** showing latest ticket updates
- **Filters**: By status, priority, department, date range

### 🛠️ Ticket Operations (Admin)
- View all tickets across all users
- **Claim** an unassigned ticket (assigns it to the logged-in admin)
- **Update status**: `Open` → `In Progress` → `Resolved`
- **Internal resolution notes**: Admins can leave private notes documenting steps taken, root cause, and resolution — invisible to end users
- Filter/sort tickets by any field
- View full ticket detail with timeline of status changes

### 👤 User Management (Admin)
- View all registered users
- Promote a user to admin or demote an admin to user
- Deactivate/reactivate user accounts

### 🎨 UI/UX
- Modern, responsive design with dark mode aesthetic
- Glassmorphism cards and subtle micro-animations
- Color-coded priority badges (`Critical` = red, `High` = orange, etc.)
- Status pills with distinct colors
- Mobile-friendly layout
- Toast notifications for actions (submit, claim, resolve)

---

## Getting Started

### Prerequisites

- **Python** 3.11+
- **pip** (Python package manager)
- **Git**

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd helpdesk-ticketing-system

# 2. Create a virtual environment
python -m venv venv

# 3. Activate the virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Create environment file
copy .env.example .env
# Edit .env and set your SECRET_KEY

# 6. Initialize the database
python -m app.db.init_db

# 7. Run the application
uvicorn app.main:app --reload --port 8000
```

### Default Admin Account

On first run, the database initializer creates a default admin:

| Field | Value |
|-------|-------|
| Email | `admin@helpdesk.dev` |
| Password | `admin123` |

> ⚠️ **Change this password immediately in production.**

### Access the Application

- **Web UI**: [http://localhost:8000](http://localhost:8000)
- **API Docs (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Project Structure

```
helpdesk-ticketing-system/
├── app/
│   ├── main.py                 # FastAPI app entry point, CORS, static files
│   ├── config.py               # Settings (SECRET_KEY, DB URL, etc.)
│   ├── auth/
│   │   ├── routes.py           # /api/auth/* endpoints (login, register)
│   │   ├── service.py          # Auth business logic (JWT, hashing)
│   │   ├── dependencies.py     # get_current_user, require_admin deps
│   │   └── schemas.py          # Pydantic models for auth
│   ├── tickets/
│   │   ├── routes.py           # /api/tickets/* endpoints
│   │   ├── service.py          # Ticket CRUD, claim, resolve logic
│   │   └── schemas.py          # Pydantic models for tickets
│   ├── admin/
│   │   ├── routes.py           # /api/admin/* endpoints (dashboard, users)
│   │   ├── service.py          # Dashboard aggregations, user mgmt
│   │   └── schemas.py          # Pydantic models for admin
│   ├── db/
│   │   ├── database.py         # SQLAlchemy engine & session factory
│   │   ├── models.py           # ORM models (User, Ticket, Note)
│   │   └── init_db.py          # DB initialization & seed data
│   └── static/                 # Frontend assets served by FastAPI
│       ├── index.html          # Login / Register page
│       ├── dashboard.html      # User ticket list page
│       ├── admin.html          # Admin dashboard page
│       ├── css/
│       │   └── styles.css      # Global styles, design tokens
│       └── js/
│           ├── auth.js         # Login/register logic
│           ├── api.js          # Fetch wrapper with JWT headers
│           ├── tickets.js      # User ticket views
│           └── admin.js        # Admin dashboard logic
├── alembic/                    # Database migration scripts
│   └── versions/
├── alembic.ini                 # Alembic config
├── requirements.txt            # Python dependencies
├── .env.example                # Environment variable template
└── README.md                   # This file
```

---

## API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/register` | Register a new user | None |
| `POST` | `/api/auth/login` | Login, receive JWT | None |
| `GET` | `/api/auth/me` | Get current user profile | Bearer |

### Tickets

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/tickets` | Create a new ticket | User |
| `GET` | `/api/tickets` | List user's own tickets | User |
| `GET` | `/api/tickets/{id}` | Get ticket detail | User (own) / Admin |

### Admin

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/admin/tickets` | List all tickets (filterable) | Admin |
| `PATCH` | `/api/admin/tickets/{id}/claim` | Claim a ticket | Admin |
| `PATCH` | `/api/admin/tickets/{id}/status` | Update ticket status | Admin |
| `POST` | `/api/admin/tickets/{id}/notes` | Add resolution note | Admin |
| `GET` | `/api/admin/tickets/{id}/notes` | Get resolution notes | Admin |
| `GET` | `/api/admin/dashboard` | Dashboard KPIs & stats | Admin |
| `GET` | `/api/admin/users` | List all users | Admin |
| `PATCH` | `/api/admin/users/{id}/role` | Change user role | Admin |

---

## Database Schema

```
┌──────────────────┐       ┌──────────────────────────────┐
│      users       │       │           tickets             │
├──────────────────┤       ├──────────────────────────────┤
│ id (PK)          │──┐    │ id (PK)                      │
│ email (UNIQUE)   │  │    │ subject                      │
│ hashed_password  │  ├───▶│ submitted_by (FK → users.id) │
│ full_name        │  │    │ assigned_to (FK → users.id)  │
│ role (enum)      │  │    │ description                  │
│ is_active        │  │    │ priority (enum)              │
│ created_at       │  │    │ department (enum)            │
└──────────────────┘  │    │ status (enum)                │
                      │    │ created_at                   │
                      │    │ updated_at                   │
                      │    └──────────┬───────────────────┘
                      │               │
                      │    ┌──────────▼───────────────────┐
                      │    │      resolution_notes        │
                      │    ├──────────────────────────────┤
                      │    │ id (PK)                      │
                      └───▶│ ticket_id (FK → tickets.id)  │
                           │ author_id (FK → users.id)    │
                           │ content                      │
                           │ created_at                   │
                           └──────────────────────────────┘
```

### Enums

| Enum | Values |
|------|--------|
| **Role** | `user`, `admin` |
| **Priority** | `low`, `medium`, `high`, `critical` |
| **Status** | `open`, `in_progress`, `resolved` |
| **Department** | `it`, `hr`, `finance`, `operations`, `marketing` |

---

## Configuration

All configuration is managed via environment variables (`.env` file):

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | JWT signing key | *(required)* |
| `DATABASE_URL` | SQLAlchemy connection string | `sqlite:///./helpdesk.db` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT token TTL | `60` |
| `DEFAULT_ADMIN_EMAIL` | Seed admin email | `admin@helpdesk.dev` |
| `DEFAULT_ADMIN_PASSWORD` | Seed admin password | `admin123` |

---

## License

MIT License — see [LICENSE](LICENSE) for details.

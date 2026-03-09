import os
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from app.auth.routes import router as auth_router
from app.tickets.routes import router as tickets_router
from app.admin.routes import router as admin_router
from app.db.database import engine, Base
from app.db.init_db import init_db

# Create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Helpdesk Ticketing System",
    description="IT Helpdesk with role-based access control",
    version="1.0.0",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(auth_router)
app.include_router(tickets_router)
app.include_router(admin_router)

# Static files
static_dir = Path(__file__).parent / "static"
if static_dir.exists():
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")


@app.on_event("startup")
def on_startup():
    """Seed the database on application startup."""
    init_db()


@app.get("/")
def serve_root():
    """Serve the login page."""
    return FileResponse(str(static_dir / "index.html"))


@app.get("/dashboard")
def serve_dashboard():
    """Serve the user dashboard."""
    return FileResponse(str(static_dir / "dashboard.html"))


@app.get("/admin")
def serve_admin():
    """Serve the admin dashboard."""
    return FileResponse(str(static_dir / "admin.html"))

"""Initialize the database and seed the default admin account."""

import bcrypt
from app.db.database import engine, SessionLocal, Base
from app.db.models import User, RoleEnum
from app.config import DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD


def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def init_db():
    """Create all tables and seed the default admin user."""
    # Create tables
    Base.metadata.create_all(bind=engine)
    print("[OK] Database tables created.")

    # Seed default admin
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == DEFAULT_ADMIN_EMAIL).first()
        if not existing:
            admin = User(
                email=DEFAULT_ADMIN_EMAIL,
                hashed_password=_hash_password(DEFAULT_ADMIN_PASSWORD),
                full_name="System Administrator",
                role=RoleEnum.admin,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"[OK] Default admin created: {DEFAULT_ADMIN_EMAIL}")
        else:
            print(f"[INFO] Admin already exists: {DEFAULT_ADMIN_EMAIL}")
    finally:
        db.close()


if __name__ == "__main__":
    init_db()

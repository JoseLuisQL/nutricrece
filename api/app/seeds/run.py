"""Run database seeds."""

import asyncio

from sqlalchemy import select

from ..database import async_session_maker
from ..models.user import User, UserRole
from ..shared.security import get_password_hash


async def seed_admin():
    """Create the initial admin user if it doesn't exist."""
    async with async_session_maker() as db:
        # Check if admin already exists
        result = await db.execute(
            select(User).where(User.email == "admin@gmail.com")
        )
        existing_admin = result.scalar_one_or_none()

        if existing_admin:
            print("Admin user already exists, skipping...")
            return

        # Create admin user
        admin = User(
            email="admin@gmail.com",
            password_hash=get_password_hash("admin123"),
            role=UserRole.admin,
            first_name="Admin",
            last_name="NutriCrece",
            is_active=True,
            consent_given=True,
        )

        db.add(admin)
        await db.commit()
        print("Admin user created successfully!")
        print("  Email: admin@gmail.com")
        print("  Password: admin123")


async def main():
    """Run all seeds."""
    print("Running database seeds...")
    await seed_admin()
    print("Seeds completed!")


if __name__ == "__main__":
    asyncio.run(main())

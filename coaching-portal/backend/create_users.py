"""
Run once to seed admin and super_admin users.
Usage:
  docker compose exec backend python create_users.py
  # or locally:
  python create_users.py
"""
import asyncio
import os
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from auth import hash_password
from models.user import User

load_dotenv()

DATABASE_URL = os.environ["DATABASE_URL"]

engine = create_async_engine(DATABASE_URL)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

USERS = [
    {"username": "superadmin", "password": "changeme123", "role": "super_admin"},
    {"username": "admin",      "password": "changeme123", "role": "admin"},
]

async def main():
    async with AsyncSessionLocal() as session:
        for u in USERS:
            user = User(
                username=u["username"],
                password_hash=hash_password(u["password"]),
                role=u["role"],
            )
            session.add(user)
        await session.commit()
    print("Created users:")
    for u in USERS:
        print(f"  {u['role']:12s}  username={u['username']}  password={u['password']}")
    print("Change passwords after first login (or re-run with updated values).")

asyncio.run(main())

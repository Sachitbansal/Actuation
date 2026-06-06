from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models import User
from auth import hash_password


async def get_user_by_username(db: AsyncSession, username: str) -> User | None:
    result = await db.execute(select(User).where(User.username == username))
    return result.scalar_one_or_none()


async def get_user_by_student_id(db: AsyncSession, student_id: int) -> User | None:
    result = await db.execute(select(User).where(User.student_id == student_id))
    return result.scalar_one_or_none()


async def update_user_password(db: AsyncSession, user: User, new_password: str) -> None:
    user.password_hash = hash_password(new_password)
    await db.flush()


async def create_user(
    db: AsyncSession,
    username: str,
    password: str,
    role: str,
    student_id: int | None = None,
) -> User:
    user = User(
        username=username,
        password_hash=hash_password(password),
        role=role,
        student_id=student_id,
    )
    db.add(user)
    await db.flush()
    return user

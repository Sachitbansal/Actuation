import asyncio
import os
import uuid as _uuid
import pytest
import pytest_asyncio

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_coaching.db"

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from httpx import AsyncClient, ASGITransport

from database import Base

TEST_DB_URL = "sqlite+aiosqlite:///./test_coaching.db"

test_engine = create_async_engine(TEST_DB_URL, echo=False)
TestSessionLocal = async_sessionmaker(test_engine, expire_on_commit=False)


async def override_get_db():
    async with TestSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


@pytest_asyncio.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session", autouse=True)
async def setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await test_engine.dispose()


@pytest_asyncio.fixture
async def db_session():
    async with TestSessionLocal() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client():
    from main import app
    from database import get_db
    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def admin_token(client: AsyncClient):
    username = f"admin_{_uuid.uuid4().hex[:8]}"
    async with TestSessionLocal() as session:
        from crud.user import create_user
        await create_user(session, username, "adminpass", "admin")
        await session.commit()
    resp = await client.post("/api/v1/auth/admin/login", json={"username": username, "password": "adminpass"})
    assert resp.status_code == 200
    return resp.json()["access_token"]


@pytest_asyncio.fixture
async def student_token(client: AsyncClient):
    import uuid
    from datetime import date
    from models import Student
    from crud.user import create_user

    username = f"student_{_uuid.uuid4().hex[:8]}"
    async with TestSessionLocal() as session:
        student = Student(name="Test Student", grade=11, enrollment_date=date.today(), share_token=uuid.uuid4())
        session.add(student)
        await session.flush()
        await create_user(session, username, "stupass", "student", student.id)
        await session.commit()
        student_id = student.id

    resp = await client.post("/api/v1/auth/student/login", json={"username": username, "password": "stupass"})
    assert resp.status_code == 200
    data = resp.json()
    return {"token": data["access_token"], "student_id": data["student_id"]}

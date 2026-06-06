# Coaching Portal

JEE/CBSE coaching institute performance tracking portal.

## Setup

### Prerequisites
- Python 3.11+
- Node 20+
- PostgreSQL 16 (or Docker)

### Development

**Backend**
```bash
cd backend
cp ../.env.example ../.env   # fill in real values
pip install -r requirements.txt
alembic upgrade head
uvicorn main:app --reload --port 8000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev   # runs on port 3000, proxies /api → localhost:8000
```

### Docker (full stack)
```bash
cp .env.example .env   # fill in values
docker compose up --build
# App available at http://localhost
```

To wipe data: `docker compose down -v`

## Create first admin user

No signup endpoint — create directly via Python script or psql:

```bash
cd backend
python3 - <<'EOF'
import asyncio
from database import AsyncSessionLocal
from crud.user import create_user

async def main():
    async with AsyncSessionLocal() as db:
        await create_user(db, "admin", "changeme", "admin")
        await db.commit()
        print("Admin created: username=admin password=changeme")

asyncio.run(main())
EOF
```

Then change the password in the DB immediately.

## Test

```bash
cd backend
pytest -v
```

## Environment variables

See `.env.example` for all required vars.

## Route summary

| Path | Access | Description |
|---|---|---|
| `/login` | Public | Admin + student login |
| `/admin/dashboard` | Admin | All students by grade |
| `/admin/students/:id` | Admin | Full profile + score editing |
| `/admin/rankings` | Admin | Exam rankings with subject breakdown |
| `/student/dashboard` | Student | Own profile + charts |
| `/student/rankings` | Student | Grade leaderboard (totals only) |
| `/share/:token` | Public | Read-only parent view |

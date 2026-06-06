# CLAUDE.md

## Project
JEE/CBSE coaching institute performance tracking portal.
Admin manages students + marks. Students/parents view own data. Rankings per exam per grade.

## Stack
- Backend: FastAPI (Python 3.11+) + PostgreSQL (asyncpg)
- ORM: SQLAlchemy 2.0 async + Alembic migrations
- Auth: JWT (python-jose) + bcrypt password hashing
- Frontend: React 18 + TypeScript + Vite
- Styling: Tailwind CSS v3
- Charts: Recharts
- HTTP client: Axios + React Query (TanStack Query v5)
- Deployment: Docker + Docker Compose + Nginx + Cloudflare Tunnel

## Repo structure
```
coaching-portal/
├── backend/
│   ├── main.py               # FastAPI app entry point
│   ├── database.py           # async engine + session factory
│   ├── models/               # SQLAlchemy ORM models
│   ├── schemas/              # Pydantic request/response schemas
│   ├── routers/              # route handlers (admin, student, share, auth)
│   ├── crud/                 # DB query functions (async)
│   ├── auth.py               # JWT creation/verification, password hashing
│   ├── dependencies.py       # FastAPI Depends (get_db, get_current_admin, get_current_student)
│   └── alembic/              # migrations
├── frontend/
│   ├── src/
│   │   ├── pages/            # route-level components
│   │   ├── components/       # shared UI components
│   │   ├── hooks/            # custom React Query hooks
│   │   ├── api/              # axios API functions
│   │   └── types/            # TypeScript interfaces
│   └── vite.config.ts
├── docker-compose.yml
└── .env                      # never commit
```

## Run commands
```bash
# backend
cd backend && uvicorn main:app --reload --port 8000

# frontend
cd frontend && npm run dev        # port 3000

# database migrations
cd backend && alembic upgrade head
cd backend && alembic revision --autogenerate -m "description"

# tests
cd backend && pytest -v
cd backend && pytest tests/test_auth.py -v   # specific file

# docker (full stack)
docker compose up --build
docker compose down -v            # also wipe volumes
```

## Database — enums and constraints
```
category:  CBSE | JEE_MAIN | JEE_ADV
subject:   PHYSICS | CHEMISTRY | MATHEMATICS
role:      admin | student
grade:     INTEGER, CHECK (grade BETWEEN 8 AND 12)
```

## Key tables
```
students              id, name, grade, enrollment_date, share_token (UUID unique), deleted_at (soft delete)
exams                 id, title, exam_date, category, created_by FK→users
student_exam_scores   id, student_id FK, exam_id FK, subject, positive_marks, negative_marks,
                      net_marks GENERATED ALWAYS AS (positive_marks - negative_marks) STORED,
                      created_at, updated_at
                      UNIQUE(student_id, exam_id, subject)
users                 id, username, password_hash, role, student_id FK nullable→students
```

## API structure
```
POST  /api/v1/auth/admin/login
POST  /api/v1/auth/student/login

/api/v1/admin/*         → require admin JWT (Depends(get_current_admin))
/api/v1/student/*       → require student JWT (Depends(get_current_student))
/api/v1/share/:token    → no auth, token resolves to one student's read-only data
```

## Access control rules — enforce at API level, not just frontend
- Student JWT → can only GET own profile (student_id in JWT must match path param)
- Student ranking endpoint → auto-filters by grade from JWT, returns rank+name+total only (NO subject breakdown)
- Share token → resolves to exactly one student, read-only, no other data exposed
- Admin → full access to all students regardless of grade
- 403 if student tries to access another student's profile or scores

## Auth pattern
```python
# dependencies.py pattern — always use these, never inline JWT checks
get_current_admin   → raises 403 if role != "admin"
get_current_student → raises 403 if role != "student"
get_db              → async session, always use with async with
```

## SQLAlchemy rules
- ALWAYS async. Never use sync Session. Always `await` queries.
- Use `async with AsyncSession` or `Depends(get_db)`
- Soft deletes: filter `deleted_at IS NULL` on all student queries
- net_marks is a generated column — never write to it

## Frontend route map
```
/login                    public, admin + student login forms
/admin/dashboard          admin only — students grouped by grade tabs
/admin/students/:id       admin only — full profile + edit controls
/admin/rankings           admin only — exam picker + grade picker + full breakdown
/student/dashboard        student only — own profile, charts, exam history
/student/rankings         student only — leaderboard (grade auto from JWT, totals only)
/share/:token             public — parent view, read-only single student profile
```

## Frontend rules
- React Query for all server state — no useEffect+fetch pattern
- API functions live in src/api/ — components never call axios directly
- Edit buttons render only when admin JWT present — check role from auth context
- Student cannot navigate to /admin/* routes — redirect to /student/dashboard
- Charts: Physics=#6366f1, Chemistry=#06b6d4, Maths=#f59e0b — consistent everywhere

## Never
- Never use sync SQLAlchemy
- Never hardcode secrets — use .env + python-dotenv / Vite env vars
- Never expose net_marks calculation in frontend — always use backend-computed value
- Never return subject breakdown to student role on ranking endpoints
- Never commit .env or __pycache__
- Never write migrations by hand — always `alembic revision --autogenerate` then review

## .env variables needed
```
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/coaching_portal
SECRET_KEY=<random 32 bytes hex>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
POSTGRES_USER=
POSTGRES_PASSWORD=
POSTGRES_DB=coaching_portal
```

## Architectural decisions (recorded during build)

### Backend
- `net_marks` uses `sqlalchemy.Computed` for PostgreSQL; tests use SQLite+aiosqlite so the model detects `DATABASE_URL` prefix and falls back to a plain column with application-side computation (positive - negative)
- Grade is embedded in the student JWT at login time so ranking endpoints don't need an extra DB round-trip to filter by grade
- `upsert_score` does a select-then-update pattern (no `ON CONFLICT`) for SQLAlchemy compatibility across dialects
- Alembic env.py uses async engine; `--autogenerate` was run against SQLite to generate the initial migration (no live PG needed at build time)
- `crud/` functions call `db.flush()` (not `commit()`) — commit is owned by the `get_db` dependency

### Frontend
- Tailwind v3 with PostCSS (not the v4 beta `@tailwindcss/vite` plugin)
- `src/api/client.ts` — single axios instance; token injected via request interceptor from localStorage
- Student Rankings page reuses `useExams` hook (same admin endpoint) since students also need to pick an exam — the endpoint requires admin JWT but students need the exam list too. **Decision**: added a public-ish exam list or reuse admin hook. Actually the `GET /admin/exams` endpoint requires admin JWT which students won't have — the student rankings page should call a different endpoint. **TODO**: add `GET /api/v1/student/exams` or expose exams without auth for the exam picker on student pages.

### Docker
- Frontend Dockerfile uses multi-stage build: Node builder → nginx:alpine
- Frontend nginx.conf only serves static files (SPA fallback); API proxying done at the outer nginx service
- `docker-compose.yml` uses healthcheck on postgres before starting backend
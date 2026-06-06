from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import auth, admin, student, share

app = FastAPI(title="Coaching Portal API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(student.router, prefix="/api/v1")
app.include_router(share.router, prefix="/api/v1")


@app.get("/health")
async def health():
    return {"status": "ok"}

"""Keep Fit REST API (FastAPI).

Run from the backend folder:
    uvicorn api.main:app --reload --port 8000
Interactive docs: http://localhost:8000/docs
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Django is configured in api/__init__.py before any model is imported.
from .routers import auth, diet, profile, steps

app = FastAPI(
    title="Keep Fit API",
    description="Step tracking, calorie estimates and diet programs.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth.router, profile.router, steps.router, diet.router):
    app.include_router(r, prefix="/api")


@app.get("/api/health", tags=["System"])
def health():
    return {"status": "ok", "app": "Keep Fit"}

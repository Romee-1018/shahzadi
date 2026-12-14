from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text

from app.core.config import settings
from app.database import Base, engine
from app import models  # noqa: F401
from app.routers import auth, scans
from app.services.analyzer import is_model_available


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    user_columns = {column["name"] for column in inspect(engine).get_columns("users")}
    if "avatar_url" not in user_columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(2048)"))
    yield


app = FastAPI(
    title="SkinAI Detect API",
    version="1.0.0",
    description="Database-backed account and scan API. Image analysis is demo-only until a trained model is connected.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins or ["*"],
    allow_origin_regex=r"^https?://(?:localhost|127\.0\.0\.1|192\.168(?:\.\d{1,3}){2})(?::(?:8081|8082|8083|19006))?$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(scans.router, prefix="/api/v1")


@app.get("/api/v1/health", tags=["health"])
def health():
    return {
        "status": "ok",
        "service": "skinai-detect-api",
        "model_available": is_model_available(),
    }


@app.exception_handler(Exception)
async def handle_unexpected_error(_request: Request, _error: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "Unexpected server error."},
    )

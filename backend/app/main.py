"""PyLens Studio — Layered FastAPI Application Entrypoint."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import CORS_ORIGINS
from .db.connection import init_db
from .routers import assessments, auth, health, practice, reviews, state, tutor


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="PyLens Studio API", version="1.0.0", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def add_security_headers(request, call_next):
        resp = await call_next(request)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return resp

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(state.router)
    app.include_router(practice.router)
    app.include_router(reviews.router)
    app.include_router(assessments.router)
    app.include_router(tutor.router)
    return app


app = create_app()

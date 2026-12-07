from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.health import health_check, readiness_check
from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.headers import SecurityHeadersMiddleware
from app.core.logging import configure_logging, get_logger
from app.core.rate_limit import RateLimitMiddleware
from app.core.redis import reset_redis_client
from app.db.base import Base
from app.db.seed import seed_demo_data
from app.db.session import dispose_engine, get_engine, get_session_factory

configure_logging()
logger = get_logger(__name__)


_db_initialized = False


async def ensure_initialized() -> None:
    global _db_initialized
    if _db_initialized:
        return
    settings = get_settings()
    engine = get_engine()
    if settings.DATABASE_URL.startswith("sqlite"):
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    factory = get_session_factory()
    async with factory() as session:
        await seed_demo_data(session)
    _db_initialized = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    await ensure_initialized()
    logger.info("AegisVault API started", extra={"extra_data": {"environment": settings.ENVIRONMENT}})
    yield
    await reset_redis_client()
    await dispose_engine()
    logger.info("AegisVault API shutdown complete")


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        docs_url="/api/docs" if settings.DEBUG else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if settings.DEBUG else None,
        lifespan=lifespan,
    )

    # Order matters: CORS -> SecurityHeaders -> RateLimit
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)

    @app.middleware("http")
    async def init_on_cold_start(request: Request, call_next):
        await ensure_initialized()
        return await call_next(request)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
        expose_headers=["X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After"],
    )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        sanitized_errors = [
            {"field": ".".join(str(loc) for loc in err.get("loc", [])), "message": err.get("msg", "Invalid input")}
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={"detail": "Validation failed.", "errors": sanitized_errors},
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail},
            headers=exc.headers,
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server exception", extra={"extra_data": {"path": request.url.path}})
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An internal error occurred. Please try again later."},
        )

    app.include_router(api_router, prefix=settings.API_V1_PREFIX)
    app.add_api_route("/health", health_check, methods=["GET"], tags=["Health"])
    app.add_api_route("/ready", readiness_check, methods=["GET"], tags=["Health"])

    return app


app = create_app()

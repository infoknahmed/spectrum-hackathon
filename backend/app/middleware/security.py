"""Security middleware for FastAPI application.

Provides:
  - Strict CORS middleware (allow localhost:3000 and deployed URLs)
  - Security headers (X-Content-Type-Options, X-Frame-Options, HSTS)
  - SlowAPI rate limiting (5/min for auth, 20/min for AI)
"""

from typing import Set

from slowapi.errors import HTTPExceptionMiddleware
from starlette.middleware.cors import CORSMiddleware

from backend.app.core.config import get_settings

settings = get_settings()

# ---------------------------------------------------------------------------
# CORS allowed origins
# ---------------------------------------------------------------------------

# Base allowed origins – expand with deployed URLs as needed
DEFAULT_ALLOWED_ORIGINS: Set[str] = {
    "http://localhost:3000",
    "http://127.0.0.1:3000",
}

# Add production domains from settings (comma-separated ALLOWED_ORIGINS)
production_origins = {
    origin.strip()
    for origin in settings.ALLOWED_ORIGINS.split(",")
    if origin.strip()
}
ALLOWED_ORIGINS = DEFAULT_ALLOWED_ORIGINS | production_origins


def add_cors_middleware(
    app,
    allow_origins: set | None = None,
    allow_methods: list | None = None,
    allow_headers: list | None = None,
) -> None:
    """Add CORS middleware to the FastAPI app.

    Args:
        app: The FastAPI application instance.
        allow_origins: Origins allowed to make requests. Defaults to
            localhost:3000 and production origins from settings.
        allow_methods: HTTP methods allowed. Defaults to common methods.
        allow_headers: Request headers allowed. Defaults to common headers.
    """
    if allow_origins is None:
        allow_origins = list(ALLOWED_ORIGINS)

    if allow_methods is None:
        allow_methods = [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
        ]

    if allow_headers is None:
        allow_headers = [
            "Authorization",
            "Content-Type",
            "Accept",
            "Origin",
            "X-Request-Id",
        ]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allow_origins,
        allow_credentials=True,
        allow_methods=allow_methods,
        allow_headers=allow_headers,
    )


# ---------------------------------------------------------------------------
# Security headers middleware
# ---------------------------------------------------------------------------

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to every response.

    Headers added:
      - X-Content-Type-Options: nosniff
      - X-Frame-Options: DENY
      - Strict-Transport-Security: max-age=31536000; includeSubDomains
    """

    async def dispatch(self, request, call_next):  # type: ignore[override]
        response = await call_next(request)

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers[
            "Strict-Transport-Security"
        ] = "max-age=31536000; includeSubDomains; preload"

        return response


# ---------------------------------------------------------------------------
# Rate limiter configuration
# ---------------------------------------------------------------------------

from slowapi import Limiter

limiter = Limiter(
    key_func=lambda: "default",  # will be overridden per-request via state
    default_limits=["100/minute"],  # general default
)


def auth_rate_limit():
    """Rate limit override for authentication endpoints: 5/minute."""
    return limiter.limit("5/minute")


def ai_rate_limit():
    """Rate limit override for AI endpoints: 20/minute."""
    return limiter.limit("20/minute")


# ---------------------------------------------------------------------------
# Register rate limit handlers on the FastAPI app
# ---------------------------------------------------------------------------

def register_rate_limit_handlers(app) -> None:
    """Register SlowAPI exception handlers on the FastAPI app.

    Must be called after all routes are defined.

    This registers:
      - app.state.limiter
      - HTTPExceptionMiddleware for 429 handling
    """
    app.state.limiter = limiter  # type: ignore[assignment]
    app.add_middleware(HTTPExceptionMiddleware)
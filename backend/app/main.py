from contextlib import asynccontextmanager
from typing import Any, Awaitable, Callable

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.api.routes import router
from app.core.config import get_settings

settings = get_settings()


class SecurityHeadersMiddleware:
    def __init__(
        self,
        app: Callable[..., Awaitable[None]],
        max_request_bytes: int,
        production: bool,
    ) -> None:
        self.app = app
        self.max_request_bytes = max_request_bytes
        self.production = production

    async def __call__(self, scope: dict[str, Any], receive: Callable, send: Callable):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_security_headers(message: dict[str, Any]) -> None:
            if message["type"] == "http.response.start":
                response_headers = list(message.get("headers", []))
                existing = {key.lower() for key, _ in response_headers}
                security_headers = [
                    (b"x-content-type-options", b"nosniff"),
                    (b"x-frame-options", b"DENY"),
                    (b"referrer-policy", b"no-referrer"),
                    (
                        b"permissions-policy",
                        b"camera=(), microphone=(), geolocation=()",
                    ),
                ]
                if self.production:
                    security_headers.append(
                        (
                            b"strict-transport-security",
                            b"max-age=31536000; includeSubDomains",
                        )
                    )
                response_headers.extend(
                    (key, value)
                    for key, value in security_headers
                    if key not in existing
                )
                message = {**message, "headers": response_headers}
            await send(message)

        headers = dict(scope.get("headers", []))
        content_length = headers.get(b"content-length")
        if content_length:
            try:
                body_size = int(content_length)
            except ValueError:
                response = JSONResponse(
                    {"detail": "Invalid Content-Length header."}, status_code=400
                )
                await response(scope, receive, send_with_security_headers)
                return
            if body_size < 0:
                response = JSONResponse(
                    {"detail": "Invalid Content-Length header."}, status_code=400
                )
                await response(scope, receive, send_with_security_headers)
                return
            if body_size > self.max_request_bytes:
                response = JSONResponse(
                    {"detail": "Request body exceeds the allowed size."},
                    status_code=413,
                )
                await response(scope, receive, send_with_security_headers)
                return

        received_bytes = 0

        async def receive_with_limit() -> dict[str, Any]:
            nonlocal received_bytes
            message = await receive()
            if message["type"] == "http.request":
                received_bytes += len(message.get("body", b""))
                if received_bytes > self.max_request_bytes:
                    raise RequestBodyTooLarge
            return message

        try:
            await self.app(scope, receive_with_limit, send_with_security_headers)
        except RequestBodyTooLarge:
            response = JSONResponse(
                {"detail": "Request body exceeds the allowed size."}, status_code=413
            )
            await response(scope, receive, send_with_security_headers)


class RequestBodyTooLarge(Exception):
    pass


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.validate_startup()
    yield


app = FastAPI(
    title="MarketMate AI API",
    version="1.0.0",
    docs_url=None if settings.app_env == "production" else "/docs",
    redoc_url=None if settings.app_env == "production" else "/redoc",
    openapi_url=None if settings.app_env == "production" else "/openapi.json",
    lifespan=lifespan,
)
app.add_middleware(
    SecurityHeadersMiddleware,
    max_request_bytes=settings.max_request_bytes,
    production=settings.app_env == "production",
)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.allowed_hosts,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Demo-Mode"],
)
app.include_router(router)

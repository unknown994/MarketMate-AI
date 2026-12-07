import logging
from typing import Dict, Optional

from fastapi import Header, HTTPException, status

from app.services.firebase import firebase_admin_available

logger = logging.getLogger(__name__)


def _verify_firebase_user(authorization: Optional[str]) -> Dict[str, object]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sign in to continue.",
        )

    token = authorization[7:].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid Firebase ID token is required.",
        )
    if not firebase_admin_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase verification is not configured on this server.",
        )

    from firebase_admin import auth

    try:
        decoded = auth.verify_id_token(token, check_revoked=True)
    except auth.CertificateFetchError as exc:
        logger.warning("Firebase certificate fetch failed during token verification.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is temporarily unavailable.",
        ) from exc
    except (
        auth.InvalidIdTokenError,
        auth.ExpiredIdTokenError,
        auth.RevokedIdTokenError,
        auth.UserDisabledError,
        auth.UserNotFoundError,
    ) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The Firebase session is invalid or expired.",
        ) from exc

    uid = decoded.get("uid")
    if not isinstance(uid, str) or not uid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The Firebase session is invalid or expired.",
        )
    if decoded.get("email_verified") is not True:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verify your email address before using the workspace.",
        )
    return {"uid": uid, "demo": False}


def require_user(
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, object]:
    return _verify_firebase_user(authorization)


def require_ai_user(
    authorization: Optional[str] = Header(default=None),
    x_demo_mode: Optional[str] = Header(default=None),
) -> Dict[str, object]:
    from app.core.config import get_settings

    settings = get_settings()
    if (
        not authorization
        and settings.demo_mode
        and x_demo_mode
        and x_demo_mode.lower() == "true"
    ):
        return {"uid": "local-demo-user", "demo": True}
    return _verify_firebase_user(authorization)

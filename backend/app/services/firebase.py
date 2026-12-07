import json
from functools import lru_cache
from typing import Any, Optional


@lru_cache
def _initialize_firebase() -> Optional[Any]:
    from app.core.config import get_settings

    settings = get_settings()
    if not settings.firebase_service_account_json and not settings.firebase_project_id:
        return None

    from google.auth.exceptions import DefaultCredentialsError

    try:
        import firebase_admin
        from firebase_admin import credentials, firestore

        try:
            app = firebase_admin.get_app()
        except ValueError:
            credential = (
                credentials.Certificate(
                    json.loads(settings.firebase_service_account_json)
                )
                if settings.firebase_service_account_json
                else credentials.ApplicationDefault()
            )
            options = (
                {"projectId": settings.firebase_project_id}
                if settings.firebase_project_id
                else None
            )
            app = firebase_admin.initialize_app(credential, options=options)
        return firestore.client(app=app)
    except (
        DefaultCredentialsError,
        ValueError,
        KeyError,
        TypeError,
    ) as exc:
        raise RuntimeError("Firebase Admin configuration is invalid.") from exc


def firebase_admin_available() -> bool:
    return _initialize_firebase() is not None


def get_firestore() -> Optional[Any]:
    return _initialize_firebase()

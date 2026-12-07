from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import app

client = TestClient(app)
DEMO_HEADERS = {"X-Demo-Mode": "true"}


def test_health_does_not_expose_configuration_details() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readiness_endpoint_is_available_in_development() -> None:
    response = client.get("/api/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready"}


def test_production_settings_reject_demo_mode(monkeypatch) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEMO_MODE", "true")
    settings = Settings()
    assert "DEMO_MODE must be false." in settings.production_readiness_gaps()


def test_valid_production_settings_require_real_integrations(monkeypatch) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEMO_MODE", "false")
    monkeypatch.setenv("GEMINI_API_KEY", "configured")
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "marketmate-prod")
    monkeypatch.setenv("CORS_ORIGINS", "https://app.marketmate.example")
    monkeypatch.setenv("ALLOWED_HOSTS", "api.marketmate.example")
    assert Settings().production_readiness_gaps() == []


def test_content_generation_requires_demo_header_or_firebase_token() -> None:
    response = client.post(
        "/api/ai/generate-content",
        json={
            "product_name": "House blend",
            "product_description": "Freshly roasted coffee",
            "category": "Cafe",
            "target_audience": "Local coffee drinkers",
            "platform": "Instagram",
            "content_type": "Caption",
            "tone": "Friendly",
            "objective": "Awareness",
        },
    )
    assert response.status_code == 401


def test_demo_content_response_is_explicitly_labeled() -> None:
    response = client.post(
        "/api/ai/generate-content",
        headers=DEMO_HEADERS,
        json={
            "product_name": "House blend",
            "product_description": "Freshly roasted coffee",
            "category": "Cafe",
            "target_audience": "Local coffee drinkers",
            "platform": "Instagram",
            "content_type": "Caption",
            "tone": "Friendly",
            "objective": "Awareness",
        },
    )
    assert response.status_code == 200
    assert response.json()["mode"] == "demo"


def test_user_data_routes_reject_demo_authentication() -> None:
    payload = {
        "name": "Weekend special",
        "description": "A short local promotion",
        "objective": "Store visits",
        "start_date": "2026-12-01",
        "end_date": "2026-12-10",
        "budget": 120,
        "platform": "Instagram",
        "target_audience": "Nearby customers",
    }
    created = client.post("/api/campaigns", headers=DEMO_HEADERS, json=payload)
    assert created.status_code == 401
    assert client.get("/api/campaigns", headers=DEMO_HEADERS).status_code == 401


def test_unverified_firebase_users_cannot_access_workspace_data(monkeypatch) -> None:
    from firebase_admin import auth

    monkeypatch.setattr("app.core.security.firebase_admin_available", lambda: True)
    monkeypatch.setattr(
        auth,
        "verify_id_token",
        lambda token, check_revoked: {"uid": "unverified-user", "email_verified": False},
    )
    response = client.get(
        "/api/campaigns",
        headers={"Authorization": "Bearer valid-shaped-test-token"},
    )
    assert response.status_code == 403


def test_security_headers_are_present() -> None:
    response = client.get("/api/health")
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"


def test_request_body_size_is_limited() -> None:
    response = client.post(
        "/api/ai/generate-content",
        content=b"x" * (1024 * 1024 + 1),
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 413

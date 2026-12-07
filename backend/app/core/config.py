import json
import os
from functools import lru_cache
from urllib.parse import urlparse

from dotenv import load_dotenv

load_dotenv()


class Settings:
    def __init__(self) -> None:
        self.app_env = os.getenv("APP_ENV", "development").strip().lower()
        if self.app_env not in {"development", "test", "production"}:
            raise ValueError("APP_ENV must be development, test, or production.")

        demo_mode = os.getenv("DEMO_MODE")
        if demo_mode is None:
            self.demo_mode = self.app_env != "production"
        elif demo_mode.strip().lower() in {"true", "1", "yes"}:
            self.demo_mode = True
        elif demo_mode.strip().lower() in {"false", "0", "no"}:
            self.demo_mode = False
        else:
            raise ValueError("DEMO_MODE must be a boolean value.")

        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
        self.firebase_service_account_json = os.getenv(
            "FIREBASE_SERVICE_ACCOUNT_JSON", ""
        ).strip()
        self.firebase_project_id = (
            os.getenv("FIREBASE_PROJECT_ID", "").strip()
            or os.getenv("GOOGLE_CLOUD_PROJECT", "").strip()
        )
        self.ai_requests_per_minute = self._positive_int(
            "AI_REQUESTS_PER_MINUTE", os.getenv("AI_REQUESTS_PER_MINUTE", "15"), 1000
        )
        self.max_request_bytes = self._positive_int(
            "MAX_REQUEST_BYTES", os.getenv("MAX_REQUEST_BYTES", "1048576"), 10485760
        )

        default_origins = (
            "http://localhost:5173,http://127.0.0.1:5173"
            if self.app_env != "production"
            else ""
        )
        self.cors_origins = self._csv(
            os.getenv("CORS_ORIGINS", default_origins)
        )
        self.allowed_hosts = self._csv(
            os.getenv(
                "ALLOWED_HOSTS",
                "*" if self.app_env != "production" else "",
            )
        )

    @staticmethod
    def _csv(value: str) -> list[str]:
        return [item.strip() for item in value.split(",") if item.strip()]

    @staticmethod
    def _positive_int(name: str, value: str, maximum: int) -> int:
        try:
            parsed = int(value)
        except ValueError as exc:
            raise ValueError(f"{name} must be an integer.") from exc
        if not 1 <= parsed <= maximum:
            raise ValueError(f"{name} must be between 1 and {maximum}.")
        return parsed

    def production_readiness_gaps(self) -> list[str]:
        if self.app_env != "production":
            return []

        gaps = []
        if self.demo_mode:
            gaps.append("DEMO_MODE must be false.")
        if not self.gemini_api_key:
            gaps.append("GEMINI_API_KEY is required.")
        if not self.firebase_project_id:
            gaps.append("FIREBASE_PROJECT_ID is required.")
        if not self.cors_origins or "*" in self.cors_origins:
            gaps.append("CORS_ORIGINS must contain explicit HTTPS origins.")
        if not self.allowed_hosts or "*" in self.allowed_hosts:
            gaps.append("ALLOWED_HOSTS must contain explicit hostnames.")

        for origin in self.cors_origins:
            parsed = urlparse(origin)
            if (
                parsed.scheme != "https"
                or not parsed.netloc
                or parsed.hostname in {"localhost", "127.0.0.1", "::1"}
                or parsed.path
                or parsed.query
                or parsed.fragment
            ):
                gaps.append("Every production CORS origin must be an HTTPS origin.")
                break

        if any(
            "://" in host or "/" in host or host.lower() == "localhost"
            for host in self.allowed_hosts
        ):
            gaps.append("ALLOWED_HOSTS must contain hostnames, not URLs or localhost.")

        if self.firebase_service_account_json:
            try:
                service_account = json.loads(self.firebase_service_account_json)
            except json.JSONDecodeError:
                gaps.append("FIREBASE_SERVICE_ACCOUNT_JSON must be valid JSON.")
            else:
                if not isinstance(service_account, dict):
                    gaps.append("FIREBASE_SERVICE_ACCOUNT_JSON must be a JSON object.")
                elif (
                    self.firebase_project_id
                    and service_account.get("project_id") != self.firebase_project_id
                ):
                    gaps.append(
                        "FIREBASE_PROJECT_ID must match the service account project."
                    )

        return gaps

    def validate_startup(self) -> None:
        gaps = self.production_readiness_gaps()
        if gaps:
            raise ValueError("Production configuration is incomplete: " + " ".join(gaps))


@lru_cache
def get_settings() -> Settings:
    return Settings()

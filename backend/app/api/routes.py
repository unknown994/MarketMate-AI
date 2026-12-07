import threading
import time
import uuid
import logging
from collections import defaultdict, deque
from typing import Any, Callable, Deque, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import get_settings
from app.core.security import require_ai_user, require_user
from app.schemas import (
    AudienceRequest,
    AudienceResult,
    CampaignPerformance,
    CampaignRecord,
    ContentRequest,
    ContentResult,
    OfferRequest,
    OffersResult,
    PerformanceResult,
    StrategyRequest,
    StrategyResult,
)
from app.services import ai
from app.services.firebase import firebase_admin_available, get_firestore

router = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)
_requests: Dict[str, Deque[float]] = defaultdict(deque)
_request_lock = threading.Lock()


def _enforce_ai_limit(uid: str) -> None:
    now = time.monotonic()
    with _request_lock:
        recent = _requests[uid]
        while recent and now - recent[0] > 60:
            recent.popleft()
        if len(recent) >= get_settings().ai_requests_per_minute:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI request limit reached. Try again in a minute.",
            )
        recent.append(now)
        if len(_requests) > 10000:
            for inactive_uid, history in list(_requests.items()):
                if not history or now - history[-1] > 60:
                    del _requests[inactive_uid]


def _run_ai(uid: str, call: Callable[..., Any], *args: Any) -> Any:
    _enforce_ai_limit(uid)
    try:
        return call(*args)
    except ai.AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc


@router.get("/health")
def health() -> Dict[str, object]:
    return {"status": "ok"}


@router.get("/health/ready")
def readiness() -> Dict[str, object]:
    settings = get_settings()
    gaps = settings.production_readiness_gaps()
    if settings.app_env == "production" and not gaps:
        try:
            if not firebase_admin_available():
                gaps.append("Firebase Admin credentials are unavailable.")
        except RuntimeError:
            logger.warning("Firebase initialization failed during readiness check.")
            gaps.append("Firebase Admin credentials are unavailable.")
    if gaps:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The service is not configured for production.",
        )
    return {"status": "ready"}


@router.post("/ai/generate-content", response_model=ContentResult)
def generate_content(
    request: ContentRequest, user: Dict[str, object] = Depends(require_ai_user)
) -> ContentResult:
    return _run_ai(str(user["uid"]), ai.generate_content, request)


@router.post("/ai/create-campaign-strategy", response_model=StrategyResult)
def create_campaign_strategy(
    request: StrategyRequest, user: Dict[str, object] = Depends(require_ai_user)
) -> StrategyResult:
    return _run_ai(str(user["uid"]), ai.create_strategy, request)


@router.post("/ai/analyze-audience", response_model=AudienceResult)
def analyze_audience(
    request: AudienceRequest, user: Dict[str, object] = Depends(require_ai_user)
) -> AudienceResult:
    return _run_ai(str(user["uid"]), ai.analyze_audience, request)


@router.post("/ai/generate-offers", response_model=OffersResult)
def generate_offers(
    request: OfferRequest, user: Dict[str, object] = Depends(require_ai_user)
) -> OffersResult:
    return _run_ai(str(user["uid"]), ai.generate_offers, request)


@router.post("/ai/analyze-performance", response_model=PerformanceResult)
def analyze_performance(
    request: CampaignPerformance, user: Dict[str, object] = Depends(require_ai_user)
) -> PerformanceResult:
    return _run_ai(str(user["uid"]), ai.analyze_performance, request.model_dump())


def _campaign_collection():
    db = get_firestore()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Campaign storage is not configured on this server.",
        )
    return db.collection("campaigns")


@router.get("/campaigns", response_model=List[CampaignRecord])
def list_campaigns(user: Dict[str, object] = Depends(require_user)) -> List[CampaignRecord]:
    uid = str(user["uid"])
    collection = _campaign_collection()
    if collection is None:
        return [
            CampaignRecord(**record)
            for record in _demo_campaigns.values()
            if record["ownerId"] == uid
        ]
    documents = collection.where("ownerId", "==", uid).stream()
    return [
        CampaignRecord(id=document.id, **document.to_dict())
        for document in documents
    ]


@router.get("/analytics")
def list_analytics(user: Dict[str, object] = Depends(require_user)) -> List[Dict[str, object]]:
    uid = str(user["uid"])
    db = get_firestore()
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Analytics storage is not configured on this server.",
        )
    documents = db.collection("campaign_metrics").where("ownerId", "==", uid).stream()
    return [
        {"id": document.id, **document.to_dict()}
        for document in documents
    ]


@router.post("/campaigns", response_model=CampaignRecord, status_code=201)
def create_campaign(
    campaign: CampaignRecord, user: Dict[str, object] = Depends(require_user)
) -> CampaignRecord:
    uid = str(user["uid"])
    campaign_id = str(uuid.uuid4())
    record = campaign.model_dump(exclude={"id"})
    record["ownerId"] = uid
    collection = _campaign_collection()
    collection.document(campaign_id).set(record)
    return CampaignRecord(id=campaign_id, **campaign.model_dump(exclude={"id"}))


@router.put("/campaigns/{campaign_id}", response_model=CampaignRecord)
def update_campaign(
    campaign_id: str,
    campaign: CampaignRecord,
    user: Dict[str, object] = Depends(require_user),
) -> CampaignRecord:
    uid = str(user["uid"])
    collection = _campaign_collection()
    record = campaign.model_dump(exclude={"id"})
    reference = collection.document(campaign_id)
    existing = reference.get()
    if not existing.exists or existing.to_dict().get("ownerId") != uid:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    reference.set({**record, "ownerId": uid}, merge=True)
    return CampaignRecord(id=campaign_id, **record)


@router.delete("/campaigns/{campaign_id}", status_code=204)
def delete_campaign(
    campaign_id: str, user: Dict[str, object] = Depends(require_user)
) -> None:
    uid = str(user["uid"])
    collection = _campaign_collection()
    reference = collection.document(campaign_id)
    existing = reference.get()
    if not existing.exists or existing.to_dict().get("ownerId") != uid:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    reference.delete()


@router.delete("/account", status_code=204)
def delete_account(user: Dict[str, object] = Depends(require_user)) -> None:
    uid = str(user["uid"])
    db = get_firestore()
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Account cleanup is unavailable until Firebase Admin is configured.",
        )

    try:
        collection_names = [
            "businesses",
            "campaigns",
            "generated_content",
            "audience_research",
            "offers",
            "campaign_metrics",
            "ai_recommendations",
        ]
        for collection_name in collection_names:
            batch = db.batch()
            batch_size = 0
            for document in (
                db.collection(collection_name)
                .where("ownerId", "==", uid)
                .stream()
            ):
                batch.delete(document.reference)
                batch_size += 1
                if batch_size == 400:
                    batch.commit()
                    batch = db.batch()
                    batch_size = 0
            if batch_size:
                batch.commit()

        from firebase_admin import auth

        auth.delete_user(uid)
    except Exception as exc:
        logger.error("Account cleanup failed (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=500,
            detail="Account deletion could not be completed. Contact support before trying again.",
        ) from exc

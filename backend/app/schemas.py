from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class ContentRequest(BaseModel):
    product_name: str = Field(min_length=1, max_length=120)
    product_description: str = Field(min_length=1, max_length=1200)
    price: Optional[str] = Field(default=None, max_length=40)
    category: str = Field(min_length=1, max_length=100)
    target_audience: str = Field(min_length=1, max_length=500)
    platform: Literal["Instagram", "Facebook", "WhatsApp", "LinkedIn", "X"]
    content_type: str = Field(min_length=1, max_length=100)
    tone: Literal[
        "Professional", "Friendly", "Funny", "Persuasive", "Luxury", "Casual", "Informative"
    ]
    language: str = Field(default="English", min_length=1, max_length=50)
    objective: str = Field(min_length=1, max_length=200)
    instructions: Optional[str] = Field(default=None, max_length=1000)
    business_name: Optional[str] = Field(default=None, max_length=120)


class ContentResult(BaseModel):
    primary_content: str
    alternatives: List[str]
    hashtags: List[str]
    suggested_cta: str
    posting_strategy: str
    mode: Literal["live", "demo"]


class StrategyRequest(BaseModel):
    product_name: str = Field(min_length=1, max_length=120)
    product_description: str = Field(min_length=1, max_length=1200)
    price: Optional[str] = Field(default=None, max_length=40)
    category: str = Field(min_length=1, max_length=100)
    location: str = Field(min_length=1, max_length=160)
    budget: float = Field(ge=0, le=10000000)
    duration_days: int = Field(ge=1, le=365)
    objective: str = Field(min_length=1, max_length=200)
    platforms: List[str] = Field(min_length=1, max_length=5)
    target_audience: Optional[str] = Field(default=None, max_length=500)
    business_name: Optional[str] = Field(default=None, max_length=120)


class CustomerPersona(BaseModel):
    name: str
    needs: List[str]
    motivations: List[str]
    pain_points: List[str]
    preferred_platforms: List[str]
    marketing_message: str


class StrategyResult(BaseModel):
    campaign_name: str
    objective: str
    target_audience: str
    personas: List[CustomerPersona]
    marketing_angle: str
    campaign_concept: str
    promotional_offer: str
    content_strategy: List[str]
    posting_schedule: List[str]
    budget_allocation: List[str]
    kpis: List[str]
    improvement_suggestions: List[str]
    generated_hypothesis_notice: str
    mode: Literal["live", "demo"]


class AudienceRequest(BaseModel):
    category: str = Field(min_length=1, max_length=100)
    product: str = Field(min_length=1, max_length=160)
    location: str = Field(min_length=1, max_length=160)
    price_range: Optional[str] = Field(default=None, max_length=80)
    business_description: str = Field(min_length=1, max_length=1200)


class AudienceSegment(BaseModel):
    name: str
    estimated_age_range: Optional[str] = None
    interests: List[str]
    needs: List[str]
    buying_motivations: List[str]
    pain_points: List[str]
    preferred_platforms: List[str]
    suggested_message: str
    recommended_offer: str


class AudienceResult(BaseModel):
    segments: List[AudienceSegment]
    notice: str
    mode: Literal["live", "demo"]


class OfferRequest(BaseModel):
    product_name: str = Field(min_length=1, max_length=120)
    product_price: float = Field(gt=0, le=10000000)
    product_cost: Optional[float] = Field(default=None, ge=0, le=10000000)
    category: str = Field(min_length=1, max_length=100)
    target_audience: str = Field(min_length=1, max_length=500)
    objective: str = Field(min_length=1, max_length=200)
    budget: Optional[float] = Field(default=None, ge=0, le=10000000)


class Offer(BaseModel):
    title: str
    mechanic: str
    discount_percent: Optional[float] = Field(default=None, ge=0, le=100)
    why_it_may_work: str
    audience: str
    benefit: str
    risks: List[str]
    duration: str
    resulting_gross_margin_percent: Optional[float] = None
    margin_warning: Optional[str] = None


class OffersResult(BaseModel):
    offers: List[Offer]
    mode: Literal["live", "demo"]


class CampaignPerformance(BaseModel):
    campaign_name: str
    objective: str
    platform: str
    content: str
    reach: int = Field(ge=0)
    impressions: int = Field(ge=0)
    engagements: int = Field(ge=0)
    clicks: int = Field(ge=0)
    conversions: int = Field(ge=0)
    spend: float = Field(ge=0)


class PerformanceResult(BaseModel):
    summary: str
    what_is_working: List[str]
    underperforming: List[str]
    potential_reasons: List[str]
    recommended_changes: List[str]
    content_improvements: List[str]
    audience_improvements: List[str]
    budget_suggestions: List[str]
    next_steps: List[str]
    data_limitations: str
    mode: Literal["live", "demo"]


class CampaignRecord(BaseModel):
    id: Optional[str] = None
    name: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=2000)
    objective: str = Field(min_length=1, max_length=200)
    start_date: str
    end_date: str
    budget: float = Field(ge=0)
    platform: str
    target_audience: str = Field(default="", max_length=500)
    status: Literal["draft", "active", "paused", "completed"] = "draft"
    promotional_offer: Optional[str] = None

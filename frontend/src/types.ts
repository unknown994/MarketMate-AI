export interface SessionUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  isDemo: boolean;
}

export interface StoredRecord {
  id: string;
  ownerId?: string;
  createdAt?: string;
}

export interface BusinessProfile extends StoredRecord {
  name: string;
  category: string;
  description: string;
  location: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  email: string;
  targetCustomer: string;
  objective: string;
}

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';

export interface Campaign extends StoredRecord {
  name: string;
  description: string;
  objective: string;
  start_date: string;
  end_date: string;
  budget: number;
  platform: string;
  target_audience: string;
  status: CampaignStatus;
  promotional_offer?: string;
}

export interface CampaignMetrics extends StoredRecord {
  campaignId: string;
  campaignName: string;
  platform: string;
  date: string;
  reach: number;
  impressions: number;
  engagements: number;
  clicks: number;
  leads: number;
  conversions: number;
  spend: number;
  attributedRevenue?: number;
  source: 'manual';
}

export interface GeneratedContent extends StoredRecord {
  title: string;
  platform: string;
  contentType: string;
  primaryContent: string;
  alternatives: string[];
  hashtags: string[];
  suggestedCta: string;
  postingStrategy: string;
  mode: 'live' | 'demo';
  associatedCampaignId?: string;
}

export interface AudienceResearch extends StoredRecord {
  product: string;
  location: string;
  notice: string;
  mode: 'live' | 'demo';
  segments: Array<{
    name: string;
    estimated_age_range?: string | null;
    interests: string[];
    needs: string[];
    buying_motivations: string[];
    pain_points: string[];
    preferred_platforms: string[];
    suggested_message: string;
    recommended_offer: string;
  }>;
}

export interface AudienceGenerationResult {
  notice: string;
  mode: 'live' | 'demo';
  segments: AudienceResearch['segments'];
}

export interface OfferSuggestion {
  title: string;
  mechanic: string;
  discount_percent?: number | null;
  why_it_may_work: string;
  audience: string;
  benefit: string;
  risks: string[];
  duration: string;
  resulting_gross_margin_percent?: number | null;
  margin_warning?: string | null;
}

export interface Offer extends OfferSuggestion, StoredRecord {
  mode: 'live' | 'demo';
  associatedCampaignId?: string;
}

export interface ContentGenerationInput {
  product_name: string;
  product_description: string;
  price?: string;
  category: string;
  target_audience: string;
  platform: string;
  content_type: string;
  tone: string;
  language: string;
  objective: string;
  instructions?: string;
  business_name?: string;
}

export interface ContentGenerationResult {
  primary_content: string;
  alternatives: string[];
  hashtags: string[];
  suggested_cta: string;
  posting_strategy: string;
  mode: 'live' | 'demo';
}

export interface OfferGenerationResult {
  offers: OfferSuggestion[];
  mode: 'live' | 'demo';
}

export interface CampaignStrategy {
  campaign_name: string;
  objective: string;
  target_audience: string;
  personas: Array<{
    name: string;
    needs: string[];
    motivations: string[];
    pain_points: string[];
    preferred_platforms: string[];
    marketing_message: string;
  }>;
  marketing_angle: string;
  campaign_concept: string;
  promotional_offer: string;
  content_strategy: string[];
  posting_schedule: string[];
  budget_allocation: string[];
  kpis: string[];
  improvement_suggestions: string[];
  generated_hypothesis_notice: string;
  mode: 'live' | 'demo';
}

export interface PerformanceAnalysis {
  summary: string;
  what_is_working: string[];
  underperforming: string[];
  potential_reasons: string[];
  recommended_changes: string[];
  content_improvements: string[];
  audience_improvements: string[];
  budget_suggestions: string[];
  next_steps: string[];
  data_limitations: string;
  mode: 'live' | 'demo';
}

export interface SavedRecommendation extends StoredRecord {
  campaignId: string;
  campaignName: string;
  analysis: PerformanceAnalysis;
}

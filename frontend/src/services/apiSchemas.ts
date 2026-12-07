import { z } from 'zod';

const textList = z.array(z.string().max(5000)).max(50);
const mode = z.enum(['live', 'demo']);

export const contentGenerationResponseSchema = z.object({
  primary_content: z.string().min(1).max(10000),
  alternatives: textList,
  hashtags: z.array(z.string().max(100)).max(50),
  suggested_cta: z.string().max(1000),
  posting_strategy: z.string().max(5000),
  mode,
});

export const audienceGenerationResponseSchema = z.object({
  notice: z.string().max(5000),
  mode,
  segments: z.array(z.object({
    name: z.string().min(1).max(200),
    estimated_age_range: z.string().max(100).nullable().optional(),
    interests: textList,
    needs: textList,
    buying_motivations: textList,
    pain_points: textList,
    preferred_platforms: z.array(z.string().max(100)).max(20),
    suggested_message: z.string().max(5000),
    recommended_offer: z.string().max(5000),
  })).max(20),
});

export const offerGenerationResponseSchema = z.object({
  mode,
  offers: z.array(z.object({
    title: z.string().min(1).max(200),
    mechanic: z.string().max(2000),
    discount_percent: z.number().min(0).max(100).nullable().optional(),
    why_it_may_work: z.string().max(5000),
    audience: z.string().max(1000),
    benefit: z.string().max(2000),
    risks: textList,
    duration: z.string().max(1000),
    resulting_gross_margin_percent: z.number().nullable().optional(),
    margin_warning: z.string().max(2000).nullable().optional(),
  })).max(20),
});

export const campaignStrategyResponseSchema = z.object({
  campaign_name: z.string().min(1).max(300),
  objective: z.string().max(1000),
  target_audience: z.string().max(2000),
  personas: z.array(z.object({
    name: z.string().max(200),
    needs: textList,
    motivations: textList,
    pain_points: textList,
    preferred_platforms: z.array(z.string().max(100)).max(20),
    marketing_message: z.string().max(5000),
  })).max(20),
  marketing_angle: z.string().max(5000),
  campaign_concept: z.string().max(5000),
  promotional_offer: z.string().max(5000),
  content_strategy: textList,
  posting_schedule: textList,
  budget_allocation: textList,
  kpis: textList,
  improvement_suggestions: textList,
  generated_hypothesis_notice: z.string().max(5000),
  mode,
});

export const performanceAnalysisResponseSchema = z.object({
  summary: z.string().max(5000),
  what_is_working: textList,
  underperforming: textList,
  potential_reasons: textList,
  recommended_changes: textList,
  content_improvements: textList,
  audience_improvements: textList,
  budget_suggestions: textList,
  next_steps: textList,
  data_limitations: z.string().max(5000),
  mode,
});

export const healthResponseSchema = z.object({
  status: z.string(),
});

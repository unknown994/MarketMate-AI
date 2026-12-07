import { z } from 'zod';
import type {
  AudienceGenerationResult,
  CampaignStrategy,
  ContentGenerationInput,
  ContentGenerationResult,
  OfferGenerationResult,
  PerformanceAnalysis,
  SessionUser,
} from '../types';
import { firebaseAuth } from '../lib/firebase';
import {
  audienceGenerationResponseSchema,
  campaignStrategyResponseSchema,
  contentGenerationResponseSchema,
  healthResponseSchema,
  offerGenerationResponseSchema,
  performanceAnalysisResponseSchema,
} from './apiSchemas';

const REQUEST_TIMEOUT_MS = 35_000;

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  const baseUrl = configured || (import.meta.env.DEV ? 'http://localhost:8000' : '');
  if (import.meta.env.PROD && baseUrl.startsWith('http://')) {
    throw new Error('Production API URLs must use HTTPS.');
  }
  return baseUrl.replace(/\/+$/, '');
}

async function fetchWithTimeout(
  path: string,
  init: RequestInit,
): Promise<Response> {
  const url = `${getApiBaseUrl()}${path}`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (reason) {
    if (controller.signal.aborted) {
      throw new Error('The request timed out. Please try again.');
    }
    throw new Error('The API is unavailable. Check your connection and try again.', {
      cause: reason,
    });
  } finally {
    window.clearTimeout(timeout);
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === 'object'
      && body !== null
      && 'detail' in body
      && typeof body.detail === 'string'
    ) {
      return body.detail;
    }
  } catch {
    return `Request failed (${response.status}).`;
  }
  return `Request failed (${response.status}).`;
}

async function postJson<TRequest, TResponse>(
  path: string,
  body: TRequest,
  user: SessionUser,
  responseSchema: z.ZodType<TResponse>,
): Promise<TResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user.isDemo) {
    headers['X-Demo-Mode'] = 'true';
  } else {
    let token: string | undefined;
    try {
      token = await firebaseAuth?.currentUser?.getIdToken();
    } catch (reason) {
      throw new Error('Your sign-in session could not be verified. Please sign in again.', {
        cause: reason,
      });
    }
    if (!token) throw new Error('Your sign-in session expired. Please sign in again.');
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetchWithTimeout(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await readError(response));

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (reason) {
    throw new Error('The API returned an unreadable response.', { cause: reason });
  }
  const parsed = responseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error('The API returned an unexpected response. Please try again.');
  }
  return parsed.data;
}

export const generateContent = (
  body: ContentGenerationInput,
  user: SessionUser,
) => postJson<ContentGenerationInput, ContentGenerationResult>(
  '/api/ai/generate-content',
  body,
  user,
  contentGenerationResponseSchema,
);

export const researchAudience = (
  body: {
    category: string;
    product: string;
    location: string;
    price_range?: string;
    business_description: string;
  },
  user: SessionUser,
) => postJson<
  {
    category: string;
    product: string;
    location: string;
    price_range?: string;
    business_description: string;
  },
  AudienceGenerationResult
>(
  '/api/ai/analyze-audience',
  body,
  user,
  audienceGenerationResponseSchema,
);

export const generateOffers = (
  body: {
    product_name: string;
    product_price: number;
    product_cost?: number;
    category: string;
    target_audience: string;
    objective: string;
    budget?: number;
  },
  user: SessionUser,
) => postJson<
  {
    product_name: string;
    product_price: number;
    product_cost?: number;
    category: string;
    target_audience: string;
    objective: string;
    budget?: number;
  },
  OfferGenerationResult
>(
  '/api/ai/generate-offers',
  body,
  user,
  offerGenerationResponseSchema,
);

export const createCampaignStrategy = (
  body: {
    product_name: string;
    product_description: string;
    price?: string;
    category: string;
    location: string;
    budget: number;
    duration_days: number;
    objective: string;
    platforms: string[];
    target_audience?: string;
    business_name?: string;
  },
  user: SessionUser,
) => postJson<
  {
    product_name: string;
    product_description: string;
    price?: string;
    category: string;
    location: string;
    budget: number;
    duration_days: number;
    objective: string;
    platforms: string[];
    target_audience?: string;
    business_name?: string;
  },
  CampaignStrategy
>(
  '/api/ai/create-campaign-strategy',
  body,
  user,
  campaignStrategyResponseSchema,
);

export const analyzeCampaignPerformance = (
  body: {
    campaign_name: string;
    objective: string;
    platform: string;
    content: string;
    reach: number;
    impressions: number;
    engagements: number;
    clicks: number;
    conversions: number;
    spend: number;
  },
  user: SessionUser,
) => postJson<
  {
    campaign_name: string;
    objective: string;
    platform: string;
    content: string;
    reach: number;
    impressions: number;
    engagements: number;
    clicks: number;
    conversions: number;
    spend: number;
  },
  PerformanceAnalysis
>(
  '/api/ai/analyze-performance',
  body,
  user,
  performanceAnalysisResponseSchema,
);

export async function deleteAccount(user: SessionUser): Promise<void> {
  if (user.isDemo) {
    throw new Error('Demo account data is stored locally and does not use this endpoint.');
  }
  const headers: Record<string, string> = {};
  const token = await firebaseAuth?.currentUser?.getIdToken();
  if (!token) throw new Error('Your sign-in session expired. Please sign in again.');
  headers.Authorization = `Bearer ${token}`;
  const response = await fetchWithTimeout('/api/account', {
    method: 'DELETE',
    headers,
  });
  if (!response.ok) throw new Error(await readError(response));
}

export async function getApiHealth(): Promise<{ status: string }> {
  const response = await fetchWithTimeout('/api/health', { method: 'GET' });
  if (!response.ok) throw new Error(await readError(response));
  const payload: unknown = await response.json();
  const parsed = healthResponseSchema.safeParse(payload);
  if (!parsed.success) throw new Error('The API returned an unexpected health response.');
  return parsed.data;
}

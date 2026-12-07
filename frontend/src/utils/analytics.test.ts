import { describe, expect, it } from 'vitest';
import type { CampaignMetrics } from '../types';
import { calculateMetrics, formatPercent } from './analytics';

const sample: CampaignMetrics = {
  id: 'metrics-1',
  campaignId: 'campaign-1',
  campaignName: 'Spring launch',
  platform: 'Instagram',
  date: '2026-12-01',
  reach: 1000,
  impressions: 2000,
  engagements: 120,
  clicks: 80,
  leads: 10,
  conversions: 8,
  spend: 40,
  attributedRevenue: 120,
  source: 'manual',
};

describe('calculateMetrics', () => {
  it('calculates marketing ratios from manually entered values', () => {
    expect(calculateMetrics(sample)).toEqual({
      engagementRate: 6,
      clickThroughRate: 4,
      conversionRate: 10,
      costPerClick: 0.5,
      returnOnAdSpend: 3,
    });
  });

  it('avoids division by zero and requires attributed revenue for ROAS', () => {
    const empty = { ...sample, impressions: 0, clicks: 0, spend: 0, attributedRevenue: undefined };
    expect(calculateMetrics(empty)).toEqual({
      engagementRate: null,
      clickThroughRate: null,
      conversionRate: null,
      costPerClick: null,
      returnOnAdSpend: null,
    });
  });

  it('formats unavailable percentages without implying a zero result', () => {
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(12.345)).toBe('12.3%');
  });
});

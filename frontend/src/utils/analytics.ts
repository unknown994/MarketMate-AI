import type { CampaignMetrics } from '../types';

export interface DerivedMetrics {
  engagementRate: number | null;
  clickThroughRate: number | null;
  conversionRate: number | null;
  costPerClick: number | null;
  returnOnAdSpend: number | null;
}

function ratio(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return (numerator / denominator) * 100;
}

export function calculateMetrics(metrics: CampaignMetrics): DerivedMetrics {
  return {
    engagementRate: ratio(metrics.engagements, metrics.impressions),
    clickThroughRate: ratio(metrics.clicks, metrics.impressions),
    conversionRate: ratio(metrics.conversions, metrics.clicks),
    costPerClick:
      metrics.clicks > 0 ? metrics.spend / metrics.clicks : null,
    returnOnAdSpend:
      metrics.attributedRevenue !== undefined && metrics.spend > 0
        ? metrics.attributedRevenue / metrics.spend
        : null,
  };
}

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)}%`;
}

export function formatCurrency(value: number | null): string {
  return value === null
    ? '—'
    : new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
      }).format(value);
}

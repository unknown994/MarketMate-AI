import { zodResolver } from '@hookform/resolvers/zod';
import { BarChart3, CircleDollarSign, Plus, TrendingUp, UsersRound, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { z } from 'zod';
import { EmptyState, ErrorState, PageHeader } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import type { Campaign, CampaignMetrics } from '../types';
import { calculateMetrics, formatCurrency, formatPercent } from '../utils/analytics';

const metricsSchema = z.object({
  campaignId: z.string().min(1, 'Choose a campaign.'),
  date: z.string().min(1, 'Choose a result date.'),
  reach: z.coerce.number().int().min(0),
  impressions: z.coerce.number().int().min(0),
  engagements: z.coerce.number().int().min(0),
  clicks: z.coerce.number().int().min(0),
  leads: z.coerce.number().int().min(0),
  conversions: z.coerce.number().int().min(0),
  spend: z.coerce.number().min(0),
  attributedRevenue: z.union([z.literal(''), z.coerce.number().min(0)]).optional(),
});
type MetricsFormInput = z.input<typeof metricsSchema>;
type MetricsFormValues = z.output<typeof metricsSchema>;

export function AnalyticsPage() {
  const campaigns = useRecords<Campaign>('campaigns');
  const { records, loading, error, save, remove } = useRecords<CampaignMetrics>('campaign_metrics');
  const { notify } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [formError, setFormError] = useState('');
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const form = useForm<MetricsFormInput, undefined, MetricsFormValues>({
    resolver: zodResolver(metricsSchema),
    defaultValues: {
      campaignId: '',
      date: today,
      reach: 0,
      impressions: 0,
      engagements: 0,
      clicks: 0,
      leads: 0,
      conversions: 0,
      spend: 0,
      attributedRevenue: '',
    },
  });

  const filtered = useMemo(() => records.filter((record) => (
    (campaignFilter === 'all' || record.campaignId === campaignFilter)
    && (platformFilter === 'all' || record.platform === platformFilter)
    && (!startDate || record.date >= startDate)
    && (!endDate || record.date <= endDate)
  )), [records, campaignFilter, platformFilter, startDate, endDate]);
  const totals = filtered.reduce((all, record) => ({
    reach: all.reach + record.reach,
    impressions: all.impressions + record.impressions,
    engagements: all.engagements + record.engagements,
    clicks: all.clicks + record.clicks,
    conversions: all.conversions + record.conversions,
    spend: all.spend + record.spend,
    revenue: all.revenue + (record.attributedRevenue ?? 0),
    hasRevenue: all.hasRevenue || record.attributedRevenue !== undefined,
  }), { reach: 0, impressions: 0, engagements: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0, hasRevenue: false });

  const aggregated = {
    engagementRate: totals.impressions > 0 ? (totals.engagements / totals.impressions) * 100 : null,
    clickThroughRate: totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : null,
    conversionRate: totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : null,
    costPerClick: totals.clicks > 0 ? totals.spend / totals.clicks : null,
    returnOnAdSpend: totals.hasRevenue && totals.spend > 0 ? totals.revenue / totals.spend : null,
  };
  const chartData = [...filtered]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((record) => ({
      date: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${record.date}T12:00:00`)),
      campaign: record.campaignName,
      impressions: record.impressions,
      engagements: record.engagements,
      clicks: record.clicks,
    }));
  const platforms = Array.from(new Set(records.map((record) => record.platform)));

  async function onSubmit(values: MetricsFormValues) {
    const campaign = campaigns.records.find((item) => item.id === values.campaignId);
    if (!campaign) {
      setFormError('Choose a campaign that exists in your workspace.');
      return;
    }
    setFormError('');
    try {
      await save({
        ...values,
        id: crypto.randomUUID(),
        campaignName: campaign.name,
        platform: campaign.platform,
        source: 'manual',
        attributedRevenue: typeof values.attributedRevenue === 'number' ? values.attributedRevenue : undefined,
      });
      notify('Campaign results saved.');
      setFormOpen(false);
      form.reset({ ...form.getValues(), date: new Date().toISOString().slice(0, 10) });
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Campaign results could not be saved.');
    }
  }

  async function deleteMetric(record: CampaignMetrics) {
    if (!window.confirm(`Delete manually entered results for ${record.campaignName} on ${record.date}?`)) return;
    try {
      await remove(record.id);
      notify('Campaign results deleted.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Results could not be deleted.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="MARKETING ANALYTICS"
        title="Measure what matters to you."
        description="Enter your own campaign results. Ratios are calculated from your inputs; no social analytics are imported automatically."
        action={<button type="button" className="button button-dark" onClick={() => setFormOpen((open) => !open)} disabled={!campaigns.records.length}><Plus size={16} /> Enter results</button>}
      />
      {error && <ErrorState message={error} />}
      {!campaigns.records.length && (
        <div className="onboarding-banner"><div className="onboarding-banner-icon"><BarChart3 size={18} /></div><div><strong>Create a campaign first</strong><p>Campaign results need to be attached to a campaign in your workspace.</p></div><a className="text-link" href="/app/campaigns">Open planner</a></div>
      )}

      {formOpen && (
        <form className="panel metrics-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="panel-heading"><div><p className="eyebrow">MANUAL RESULTS</p><h2>What did you measure?</h2></div><button type="button" className="icon-button" aria-label="Close form" onClick={() => setFormOpen(false)}><X size={17} /></button></div>
          {formError && <ErrorState message={formError} />}
          <div className="form-three-col">
            <Field label="Campaign" error={form.formState.errors.campaignId?.message}><select {...form.register('campaignId')}><option value="">Choose campaign</option>{campaigns.records.map((campaign) => <option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</select></Field>
            <Field label="Result date" error={form.formState.errors.date?.message}><input type="date" {...form.register('date')} /></Field>
            <Field label="Reach"><input type="number" min="0" step="1" {...form.register('reach')} /></Field>
          </div>
          <div className="form-three-col">
            <Field label="Impressions"><input type="number" min="0" step="1" {...form.register('impressions')} /></Field>
            <Field label="Engagements"><input type="number" min="0" step="1" {...form.register('engagements')} /></Field>
            <Field label="Clicks"><input type="number" min="0" step="1" {...form.register('clicks')} /></Field>
            <Field label="Leads"><input type="number" min="0" step="1" {...form.register('leads')} /></Field>
            <Field label="Conversions"><input type="number" min="0" step="1" {...form.register('conversions')} /></Field>
            <Field label="Advertising spend"><input type="number" min="0" step="0.01" {...form.register('spend')} /></Field>
          </div>
          <Field label="Attributed revenue (optional)"><input type="number" min="0" step="0.01" placeholder="Only enter revenue you can attribute to this campaign" {...form.register('attributedRevenue')} /></Field>
          <div className="form-actions"><span className="form-footnote">Source: manually entered by you</span><button type="submit" className="button button-dark" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Saving…' : 'Save results'}</button></div>
        </form>
      )}

      <div className="analytics-filters panel">
        <div className="analytics-filter-heading"><span><FilterIcon /> Refine results</span><small>{filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}</small></div>
        <div className="filter-controls">
          <label><span>Campaign</span><select value={campaignFilter} onChange={(event) => setCampaignFilter(event.target.value)}><option value="all">All campaigns</option>{campaigns.records.map((campaign) => <option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</select></label>
          <label><span>Platform</span><select value={platformFilter} onChange={(event) => setPlatformFilter(event.target.value)}><option value="all">All platforms</option>{platforms.map((platform) => <option key={platform}>{platform}</option>)}</select></label>
          <label><span>From</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          <label><span>To</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
        </div>
      </div>

      <section className="stat-grid analytics-stat-grid">
        <MetricCard title="Reach" value={totals.reach ? totals.reach.toLocaleString() : '—'} icon={UsersRound} note="Manually recorded" />
        <MetricCard title="Engagement rate" value={formatPercent(aggregated.engagementRate)} icon={TrendingUp} note="Engagements ÷ impressions" />
        <MetricCard title="Click-through rate" value={formatPercent(aggregated.clickThroughRate)} icon={BarChart3} note="Clicks ÷ impressions" />
        <MetricCard title="Cost per click" value={formatCurrency(aggregated.costPerClick)} icon={CircleDollarSign} note="Spend ÷ clicks" />
      </section>

      <section className="analytics-chart-grid">
        <article className="panel">
          <div className="panel-heading"><div><p className="eyebrow">RECORDED RESULTS</p><h2>Impressions & engagement</h2></div><span className="manual-data-tag">MANUAL DATA</span></div>
          {chartData.length ? (
            <div className="chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#eee9e2" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#8b877f', fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8b877f', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #ebe7df' }} />
                  <Bar dataKey="impressions" fill="#8170be" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="engagements" fill="#d2a27d" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState icon={BarChart3} title="No results in this view" description="Add manually measured data or adjust your filters." />}
        </article>
        <article className="panel analytics-summary">
          <div className="panel-heading"><div><p className="eyebrow">DERIVED METRICS</p><h2>At a glance</h2></div></div>
          <Derived label="Conversion rate" value={formatPercent(aggregated.conversionRate)} formula="Conversions ÷ clicks" />
          <Derived label="Return on ad spend" value={aggregated.returnOnAdSpend === null ? '—' : `${aggregated.returnOnAdSpend.toFixed(2)}×`} formula="Attributed revenue ÷ spend" />
          <p className="analytics-integrity-note">ROAS appears only when both attributed revenue and ad spend are recorded. Zero denominators are shown as —.</p>
        </article>
      </section>

      <section className="panel results-table-panel">
        <div className="panel-heading"><div><p className="eyebrow">YOUR ENTRIES</p><h2>Campaign results</h2></div><span className="manual-data-tag">MANUAL DATA</span></div>
        {loading ? <div className="loading-state"><span className="loading-spinner" />Loading recorded results…</div> : filtered.length ? (
          <div className="table-scroll"><table><thead><tr><th>Date</th><th>Campaign</th><th>Platform</th><th>Reach</th><th>Impressions</th><th>Clicks</th><th>Conversions</th><th>Engagement</th><th /></tr></thead><tbody>
            {filtered.map((record) => <tr key={record.id}><td>{record.date}</td><td>{record.campaignName}</td><td>{record.platform}</td><td>{record.reach.toLocaleString()}</td><td>{record.impressions.toLocaleString()}</td><td>{record.clicks.toLocaleString()}</td><td>{record.conversions.toLocaleString()}</td><td>{formatPercent(calculateMetrics(record).engagementRate)}</td><td><button type="button" className="icon-button table-delete" aria-label={`Delete ${record.campaignName} results`} onClick={() => void deleteMetric(record)}><X size={15} /></button></td></tr>)}
          </tbody></table></div>
        ) : <EmptyState icon={BarChart3} title="Your results will live here" description="No measured performance data has been added yet." />}
      </section>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, note }: { title: string; value: string; icon: typeof UsersRound; note: string }) {
  return <article className="stat-card"><div className="stat-card-top"><span className="stat-icon icon-lilac"><Icon size={17} /></span><span className="stat-label">{title}</span></div><strong className="stat-value">{value}</strong><span className="stat-detail">{note}</span></article>;
}

function Derived({ label, value, formula }: { label: string; value: string; formula: string }) {
  return <div className="derived-row"><div><b>{label}</b><small>{formula}</small></div><strong>{value}</strong></div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}

function FilterIcon() {
  return <BarChart3 size={14} />;
}

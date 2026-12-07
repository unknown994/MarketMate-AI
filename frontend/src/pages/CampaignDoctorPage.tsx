import { Activity, ArrowRight, Lightbulb, Sparkles, Stethoscope } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { DemoBadge, EmptyState, ErrorState, PageHeader } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import { analyzeCampaignPerformance } from '../services/api';
import type {
  Campaign,
  CampaignMetrics,
  GeneratedContent,
  PerformanceAnalysis,
  SavedRecommendation,
} from '../types';

export function CampaignDoctorPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const campaigns = useRecords<Campaign>('campaigns');
  const metrics = useRecords<CampaignMetrics>('campaign_metrics');
  const content = useRecords<GeneratedContent>('generated_content');
  const recommendations = useRecords<SavedRecommendation>('ai_recommendations');
  const [campaignId, setCampaignId] = useState('');
  const [analysis, setAnalysis] = useState<PerformanceAnalysis | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const campaign = campaigns.records.find((item) => item.id === campaignId);
  const campaignMetrics = useMemo(
    () => metrics.records.filter((record) => record.campaignId === campaignId),
    [metrics.records, campaignId],
  );
  const total = campaignMetrics.reduce((all, record) => ({
    reach: all.reach + record.reach,
    impressions: all.impressions + record.impressions,
    engagements: all.engagements + record.engagements,
    clicks: all.clicks + record.clicks,
    conversions: all.conversions + record.conversions,
    spend: all.spend + record.spend,
  }), { reach: 0, impressions: 0, engagements: 0, clicks: 0, conversions: 0, spend: 0 });

  async function runAnalysis() {
    if (!user || !campaign || !campaignMetrics.length) return;
    setError('');
    setLoading(true);
    const associatedContent = content.records
      .filter((record) => record.associatedCampaignId === campaign.id)
      .map((record) => record.primaryContent)
      .join('\n');
    try {
      setAnalysis(await analyzeCampaignPerformance({
        campaign_name: campaign.name,
        objective: campaign.objective,
        platform: campaign.platform,
        content: associatedContent || 'No saved content was linked to this campaign.',
        ...total,
      }, user));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Campaign analysis could not be completed.');
    } finally {
      setLoading(false);
    }
  }

  async function saveAnalysis() {
    if (!analysis || !campaign) return;
    try {
      await recommendations.save({
        id: crypto.randomUUID(),
        campaignId: campaign.id,
        campaignName: campaign.name,
        analysis,
      });
      notify('Campaign recommendations saved.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Recommendations could not be saved.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="AI CAMPAIGN DOCTOR" title="Find a thoughtful next step." description="Review a campaign using the results you entered and get recommendations grounded in those inputs." />
      {error && <ErrorState message={error} />}
      <section className="panel doctor-select-panel">
        <div className="doctor-select-copy"><span className="panel-icon icon-lilac"><Stethoscope size={18} /></span><div><h2>Choose a campaign to review</h2><p>Campaign analysis uses only your manually entered results. It cannot verify platform data or prove why a result happened.</p></div></div>
        <div className="doctor-select-control">
          <label className="field"><span>Campaign</span><select value={campaignId} onChange={(event) => { setCampaignId(event.target.value); setAnalysis(null); }}><option value="">Choose campaign</option>{campaigns.records.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
          <button type="button" className="button button-dark" onClick={() => void runAnalysis()} disabled={!campaign || campaignMetrics.length === 0 || loading}>
            <Sparkles size={15} /> {loading ? 'Reviewing your data…' : 'Review campaign'}
          </button>
        </div>
        {campaign && (
          <div className="doctor-input-summary">
            <span><b>{campaignMetrics.length}</b> manual result {campaignMetrics.length === 1 ? 'entry' : 'entries'}</span>
            <span><b>{total.impressions.toLocaleString()}</b> impressions</span>
            <span><b>{total.clicks.toLocaleString()}</b> clicks</span>
            <span><b>{total.conversions.toLocaleString()}</b> conversions</span>
            {campaignMetrics.length === 0 && <Link to={`/app/analytics?campaign=${campaign.id}`}>Add measured results <ArrowRight size={13} /></Link>}
          </div>
        )}
      </section>

      {analysis ? (
        <section className="panel doctor-report">
          <div className="panel-heading"><div><p className="eyebrow">CAMPAIGN REVIEW</p><h2>{campaign?.name}</h2></div><DemoBadge mode={analysis.mode} /></div>
          <div className="doctor-summary"><span><Activity size={17} /></span><p>{analysis.summary}</p></div>
          <div className="doctor-report-grid">
            <RecommendationGroup title="What may be working" items={analysis.what_is_working} tone="positive" />
            <RecommendationGroup title="What to look at" items={analysis.underperforming} tone="caution" />
            <RecommendationGroup title="Possible explanations" items={analysis.potential_reasons} tone="neutral" />
            <RecommendationGroup title="Content improvements" items={analysis.content_improvements} tone="violet" />
            <RecommendationGroup title="Audience ideas" items={analysis.audience_improvements} tone="sage" />
            <RecommendationGroup title="Budget considerations" items={analysis.budget_suggestions} tone="peach" />
          </div>
          <RecommendationGroup title="Recommended changes" items={analysis.recommended_changes} tone="violet" />
          <RecommendationGroup title="Your next steps" items={analysis.next_steps} tone="neutral" />
          <div className="data-limitation-note"><Lightbulb size={15} /><span>{analysis.data_limitations} Recommendations are suggestions, not guaranteed outcomes. Small data samples may not represent future performance.</span></div>
          <div className="form-actions"><span className="form-footnote">Analysis based on {campaignMetrics.length} manually entered result {campaignMetrics.length === 1 ? 'entry' : 'entries'}.</span><button type="button" className="button button-dark" onClick={() => void saveAnalysis()}>Save recommendations</button></div>
        </section>
      ) : (
        <div className="panel doctor-empty">
          <EmptyState
            icon={Stethoscope}
            title={!campaigns.records.length ? 'Create a campaign to begin.' : !campaignMetrics.length && campaign ? 'This campaign has no measured results yet.' : 'Your campaign review will appear here.'}
            description={!campaigns.records.length ? 'Add a campaign draft, then enter the results you collect.' : !campaignMetrics.length && campaign ? 'Enter manually measured impressions, clicks, spend, and conversions in analytics before asking for a review.' : 'Choose a campaign with recorded results. The AI will identify possible improvements without claiming causation.'}
            action={!campaigns.records.length
              ? <Link to="/app/campaigns" className="button button-outline">Open campaign planner <ArrowRight size={14} /></Link>
              : !campaignMetrics.length && campaign
                ? <Link to={`/app/analytics?campaign=${campaign.id}`} className="button button-outline">Enter results <ArrowRight size={14} /></Link>
                : undefined}
          />
        </div>
      )}
      {recommendations.records.length > 0 && <p className="saved-record-note">{recommendations.records.length} saved campaign {recommendations.records.length === 1 ? 'review' : 'reviews'}.</p>}
    </div>
  );
}

function RecommendationGroup({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (!items.length) return null;
  return (
    <article className={`recommendation-group recommendation-${tone}`}>
      <h3>{title}</h3>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </article>
  );
}

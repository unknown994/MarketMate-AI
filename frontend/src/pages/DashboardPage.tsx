import {
  ArrowRight,
  BarChart3,
  FileText,
  Gift,
  Megaphone,
  Plus,
  Sparkles,
  Target,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../auth/AuthProvider';
import { EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge } from '../components/PageParts';
import { useRecords } from '../hooks/useRecords';
import type { BusinessProfile, Campaign, CampaignMetrics, GeneratedContent } from '../types';
import { formatPercent } from '../utils/analytics';

const quickActions = [
  { to: '/app/content', label: 'Generate content', icon: Sparkles, color: 'lilac' },
  { to: '/app/campaigns', label: 'Create a campaign', icon: Megaphone, color: 'peach' },
  { to: '/app/audience', label: 'Find my audience', icon: UsersRound, color: 'sage' },
  { to: '/app/offers', label: 'Generate an offer', icon: Gift, color: 'blue' },
];

export function DashboardPage() {
  const [today] = useState(() => new Date());
  const { user, isDemoMode } = useAuth();
  const campaigns = useRecords<Campaign>('campaigns');
  const content = useRecords<GeneratedContent>('generated_content');
  const metrics = useRecords<CampaignMetrics>('campaign_metrics');
  const businesses = useRecords<BusinessProfile>('businesses');
  const profile = businesses.records.find((record) => record.id === 'profile');
  const loading = campaigns.loading || content.loading || metrics.loading || businesses.loading;
  const errors = [campaigns.error, content.error, metrics.error, businesses.error].filter(Boolean);

  const impressions = metrics.records.reduce((total, record) => total + record.impressions, 0);
  const engagements = metrics.records.reduce((total, record) => total + record.engagements, 0);
  const reach = metrics.records.reduce((total, record) => total + record.reach, 0);
  const clicks = metrics.records.reduce((total, record) => total + record.clicks, 0);
  const conversions = metrics.records.reduce((total, record) => total + record.conversions, 0);
  const engagementRate = impressions > 0 ? (engagements / impressions) * 100 : null;
  const conversionRate = clicks > 0 ? (conversions / clicks) * 100 : null;
  const chartData = [...metrics.records]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10)
    .map((item) => ({
      date: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${item.date}T12:00:00`)),
      impressions: item.impressions,
      engagements: item.engagements,
    }));

  if (loading) return <LoadingState />;

  return (
    <div className="page-content">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(today)}
        title={`Good to see you, ${user?.displayName?.split(' ')[0] || 'there'}.`}
        description={profile ? `Here’s what’s happening with ${profile.name}.` : 'Let’s make your next marketing move a little clearer.'}
        action={<Link className="button button-dark" to="/app/autopilot"><Sparkles size={15} /> Build a strategy</Link>}
      />

      {errors.map((error) => <ErrorState key={error} message={error} />)}

      {!profile && (
        <div className="onboarding-banner">
          <div className="onboarding-banner-icon"><Target size={19} /></div>
          <div><strong>Set up your business profile</strong><p>A few details make your content and campaign ideas much more relevant.</p></div>
          <Link className="text-link" to="/onboarding">Complete profile <ArrowRight size={15} /></Link>
        </div>
      )}

      {isDemoMode && (
        <div className="workspace-notice"><span className="demo-pulse" /> Demo workspace · data is saved in this browser only.</div>
      )}

      <section className="stat-grid dashboard-stat-grid" aria-label="Business overview">
        <StatCard label="Total campaigns" value={String(campaigns.records.length)} icon={Megaphone} color="lilac" detail={`${campaigns.records.filter((item) => item.status === 'active').length} active`} />
        <StatCard label="Generated content" value={String(content.records.length)} icon={FileText} color="peach" detail="Saved in your library" />
        <StatCard label="Tracked reach" value={reach ? reach.toLocaleString() : '—'} icon={UsersRound} color="sage" detail={reach ? 'Manually entered results' : 'Add your campaign results'} />
        <StatCard label="Engagement rate" value={formatPercent(engagementRate)} icon={BarChart3} color="blue" detail={engagementRate === null ? 'No measured data yet' : 'Based on recorded impressions'} />
        <StatCard label="Conversion rate" value={formatPercent(conversionRate)} icon={Target} color="lilac" detail={conversionRate === null ? 'No measured data yet' : 'Conversions ÷ clicks'} />
      </section>

      <section className="quick-actions-section">
        <div className="section-title-row"><div><p className="eyebrow">A useful next step</p><h2>What would you like to work on?</h2></div></div>
        <div className="quick-action-grid">
          {quickActions.map(({ to, label, icon: Icon, color }) => (
            <Link to={to} className="quick-action-card" key={to}>
              <span className={`action-icon icon-${color}`}><Icon size={18} /></span>
              <span>{label}</span>
              <ArrowRight size={16} className="action-arrow" />
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-lower-grid">
        <div className="panel chart-panel">
          <div className="panel-heading"><div><p className="eyebrow">Only your entered data</p><h2>Campaign activity</h2></div><Link to="/app/analytics" className="text-link">View analytics <ArrowRight size={14} /></Link></div>
          {chartData.length ? (
            <>
              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#eee9e2" vertical={false} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#8b877f', fontSize: 11 }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8b877f', fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #ebe7df', boxShadow: '0 12px 30px #27221b14' }} />
                    <Line type="monotone" dataKey="impressions" stroke="#7662bf" strokeWidth={2.5} dot={{ r: 3, fill: '#7662bf' }} />
                    <Line type="monotone" dataKey="engagements" stroke="#c58f68" strokeWidth={2.5} dot={{ r: 3, fill: '#c58f68' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-footnote">All metrics are entered by you. No social platform data is imported automatically.</p>
            </>
          ) : (
            <EmptyState icon={BarChart3} title="Your first data point starts here" description="Add manually measured campaign results to see your activity chart.">
              <Link to="/app/analytics" className="button button-outline"><Plus size={15} /> Enter campaign results</Link>
            </EmptyState>
          )}
        </div>

        <div className="panel campaign-panel">
          <div className="panel-heading"><div><p className="eyebrow">Keep things moving</p><h2>Recent campaigns</h2></div><Link to="/app/campaigns" className="icon-link" aria-label="All campaigns"><ArrowRight size={16} /></Link></div>
          {campaigns.records.length ? (
            <div className="recent-campaigns">
              {campaigns.records.slice(0, 4).map((campaign) => (
                <div className="recent-campaign" key={campaign.id}>
                  <span className="campaign-mini-icon"><Megaphone size={15} /></span>
                  <div className="recent-campaign-copy"><strong>{campaign.name}</strong><small>{campaign.platform}</small></div>
                  <StatusBadge status={campaign.status} />
                </div>
              ))}
              <Link to="/app/campaigns" className="panel-bottom-link">Manage campaigns <ArrowRight size={14} /></Link>
            </div>
          ) : (
            <EmptyState icon={Megaphone} title="A clean slate" description="Create your first campaign draft and shape it around a clear goal.">
              <Link to="/app/campaigns" className="text-link">Create a campaign <ArrowRight size={14} /></Link>
            </EmptyState>
          )}
        </div>
      </section>

      <section className="panel recent-content-panel">
        <div className="panel-heading"><div><p className="eyebrow">YOUR LATEST DRAFTS</p><h2>Recent AI-generated content</h2></div><Link to="/app/library" className="text-link">Open library <ArrowRight size={14} /></Link></div>
        {content.records.length ? (
          <div className="recent-content-grid">
            {content.records.slice(0, 3).map((item) => (
              <article key={item.id}>
                <span>{item.platform} · {item.contentType}</span>
                <p>{item.primaryContent}</p>
                <Link to="/app/library">Review draft <ArrowRight size={13} /></Link>
              </article>
            ))}
          </div>
        ) : <EmptyState icon={FileText} title="No saved content yet" description="Your saved drafts will appear here after you create them in the content studio." action={<Link to="/app/content" className="text-link">Open content studio <ArrowRight size={14} /></Link>} />}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  detail,
}: {
  label: string;
  value: string;
  icon: typeof Megaphone;
  color: string;
  detail: string;
}) {
  return (
    <article className="stat-card">
      <div className="stat-card-top"><span className={`stat-icon icon-${color}`}><Icon size={17} /></span><span className="stat-label">{label}</span></div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </article>
  );
}

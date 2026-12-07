import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  CalendarDays,
  Edit3,
  Filter,
  Megaphone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { z } from 'zod';
import { EmptyState, ErrorState, PageHeader, StatusBadge } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import type { Campaign, CampaignStatus } from '../types';

const campaignSchema = z.object({
  name: z.string().min(2, 'Add a campaign name.').max(160),
  description: z.string().max(2000),
  objective: z.string().min(2, 'Choose a campaign objective.'),
  start_date: z.string().min(1, 'Choose a start date.'),
  end_date: z.string().min(1, 'Choose an end date.'),
  budget: z.coerce.number().min(0, 'Budget cannot be negative.'),
  platform: z.string().min(1, 'Choose a platform.'),
  target_audience: z.string().max(500),
  status: z.enum(['draft', 'active', 'paused', 'completed']),
  promotional_offer: z.string().optional(),
}).refine((value) => value.end_date >= value.start_date, {
  path: ['end_date'],
  message: 'End date must be on or after the start date.',
});
type CampaignFormInput = z.input<typeof campaignSchema>;
type CampaignFormValues = z.output<typeof campaignSchema>;

const emptyValues: CampaignFormValues = {
  name: '',
  description: '',
  objective: '',
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  budget: 0,
  platform: 'Instagram',
  target_audience: '',
  status: 'draft',
  promotional_offer: '',
};

const statusFilters = ['all', 'draft', 'active', 'paused', 'completed'] as const;

export function CampaignsPage() {
  const { records, loading, error, save, remove } = useRecords<Campaign>('campaigns');
  const { notify } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]>('all');
  const [view, setView] = useState<'cards' | 'calendar'>('cards');
  const form = useForm<CampaignFormInput, undefined, CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: emptyValues,
  });

  const filtered = useMemo(() => records.filter((campaign) => {
    const matchesText = `${campaign.name} ${campaign.objective} ${campaign.platform}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (statusFilter === 'all' || campaign.status === statusFilter);
  }), [records, query, statusFilter]);

  function startCreate() {
    setEditing(null);
    form.reset(emptyValues);
    setFormOpen(true);
  }

  function startEdit(campaign: Campaign) {
    setEditing(campaign);
    form.reset({
      name: campaign.name,
      description: campaign.description,
      objective: campaign.objective,
      start_date: campaign.start_date,
      end_date: campaign.end_date,
      budget: campaign.budget,
      platform: campaign.platform,
      target_audience: campaign.target_audience,
      status: campaign.status,
      promotional_offer: campaign.promotional_offer ?? '',
    });
    setFormOpen(true);
  }

  async function onSubmit(values: CampaignFormValues) {
    try {
      await save({ ...values, id: editing?.id ?? crypto.randomUUID() });
      notify(editing ? 'Campaign updated.' : 'Campaign draft created.');
      setFormOpen(false);
      setEditing(null);
    } catch (reason) {
      form.setError('root', { message: reason instanceof Error ? reason.message : 'Campaign could not be saved.' });
    }
  }

  async function deleteCampaign(campaign: Campaign) {
    if (!window.confirm(`Delete “${campaign.name}”? This cannot be undone.`)) return;
    try {
      await remove(campaign.id);
      notify('Campaign deleted.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Campaign could not be deleted.', 'error');
    }
  }

  async function changeStatus(campaign: Campaign, status: CampaignStatus) {
    try {
      await save({ ...campaign, status });
      notify(`Campaign marked ${status}.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Campaign status could not be changed.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="CAMPAIGN PLANNER"
        title="Keep your campaigns in view."
        description="Shape a plan, keep a draft, and move it forward when you’re ready."
        action={<button type="button" className="button button-dark" onClick={startCreate}><Plus size={16} /> New campaign</button>}
      />
      {error && <ErrorState message={error} />}

      {formOpen && (
        <form className="panel campaign-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="panel-heading"><div><p className="eyebrow">{editing ? 'EDIT CAMPAIGN' : 'NEW CAMPAIGN'}</p><h2>{editing ? 'Refine your plan' : 'Start with the essentials'}</h2></div><button type="button" className="icon-button" aria-label="Close form" onClick={() => setFormOpen(false)}><X size={17} /></button></div>
          <div className="form-two-col">
            <Field label="Campaign name" error={form.formState.errors.name?.message}><input placeholder="e.g. Winter menu launch" {...form.register('name')} /></Field>
            <Field label="Campaign objective" error={form.formState.errors.objective?.message}><input placeholder="Store visits, awareness…" {...form.register('objective')} /></Field>
          </div>
          <Field label="Description"><textarea rows={2} placeholder="What are you promoting and why?" {...form.register('description')} /></Field>
          <div className="form-three-col">
            <Field label="Start date" error={form.formState.errors.start_date?.message}><input type="date" {...form.register('start_date')} /></Field>
            <Field label="End date" error={form.formState.errors.end_date?.message}><input type="date" {...form.register('end_date')} /></Field>
            <Field label="Budget" error={form.formState.errors.budget?.message}><input type="number" min="0" step="1" {...form.register('budget')} /></Field>
          </div>
          <div className="form-two-col">
            <Field label="Platform"><select {...form.register('platform')}><option>Instagram</option><option>Facebook</option><option>WhatsApp</option><option>LinkedIn</option><option>X</option><option>Multiple channels</option></select></Field>
            <Field label="Status"><select {...form.register('status')}><option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option></select></Field>
          </div>
          <Field label="Target audience"><input placeholder="Who do you hope to reach?" {...form.register('target_audience')} /></Field>
          <Field label="Promotional offer (optional)"><input placeholder="Bundle, first-visit offer, or none" {...form.register('promotional_offer')} /></Field>
          {form.formState.errors.root?.message && <ErrorState message={form.formState.errors.root.message} />}
          <div className="form-actions"><button type="button" className="button button-muted" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="button button-dark" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Save campaign draft'}</button></div>
        </form>
      )}

      <div className="campaign-toolbar">
        <label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search campaigns" aria-label="Search campaigns" /></label>
        <div className="filter-field"><Filter size={15} /><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as (typeof statusFilters)[number])}>{statusFilters.map((status) => <option value={status} key={status}>{status === 'all' ? 'All statuses' : status}</option>)}</select></div>
        <div className="campaign-view-toggle" role="group" aria-label="Campaign display mode">
          <button type="button" aria-pressed={view === 'cards'} className={view === 'cards' ? 'selected' : ''} onClick={() => setView('cards')}>Cards</button>
          <button type="button" aria-pressed={view === 'calendar'} className={view === 'calendar' ? 'selected' : ''} onClick={() => setView('calendar')}>Calendar</button>
        </div>
      </div>

      {loading ? <div className="panel"><div className="loading-state"><span className="loading-spinner" />Loading campaigns…</div></div> : filtered.length ? (
        view === 'calendar' ? <CampaignCalendar campaigns={filtered} /> : <div className="campaign-grid">
          {filtered.map((campaign) => (
            <article className="campaign-card" key={campaign.id}>
              <div className="campaign-card-top"><span className="campaign-card-icon"><Megaphone size={18} /></span><StatusBadge status={campaign.status} /></div>
              <Link className="campaign-card-title" to={`/app/campaigns/${campaign.id}`}>{campaign.name}<ArrowRight size={15} /></Link>
              <p>{campaign.description || campaign.objective}</p>
              <div className="campaign-card-meta"><span><CalendarDays size={14} />{campaign.start_date} – {campaign.end_date}</span><span>{campaign.platform}</span></div>
              <div className="campaign-card-footer"><span>Budget <b>{campaign.budget.toLocaleString()}</b></span><div className="campaign-card-actions"><button type="button" aria-label={`Edit ${campaign.name}`} onClick={() => startEdit(campaign)}><Edit3 size={15} /></button><button type="button" aria-label={`Delete ${campaign.name}`} onClick={() => void deleteCampaign(campaign)}><Trash2 size={15} /></button><StatusMenu campaign={campaign} onChange={changeStatus} /></div></div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel campaign-empty-panel">
          <EmptyState
            icon={Megaphone}
            title={query || statusFilter !== 'all' ? 'No campaigns match that filter.' : 'Your campaign planner is ready.'}
            description={query || statusFilter !== 'all' ? 'Try another search or status.' : 'Save a draft to organize your next promotion. Nothing is published automatically.'}
            action={query || statusFilter !== 'all' ? undefined : <button type="button" className="button button-dark" onClick={startCreate}><Plus size={15} /> Create first campaign</button>}
          />
        </div>
      )}
    </div>
  );
}

function CampaignCalendar({ campaigns }: { campaigns: Campaign[] }) {
  const grouped = campaigns.reduce<Record<string, Campaign[]>>((groups, campaign) => {
    const date = new Date(`${campaign.start_date}T12:00:00`);
    const month = Number.isNaN(date.getTime())
      ? 'Date not set'
      : new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date);
    groups[month] = [...(groups[month] ?? []), campaign];
    return groups;
  }, {});
  return (
    <div className="calendar-agenda">
      {Object.entries(grouped).map(([month, items]) => (
        <section className="panel calendar-month" key={month}>
          <div className="calendar-month-heading"><CalendarDays size={16} /><h2>{month}</h2><span>{items.length} {items.length === 1 ? 'campaign' : 'campaigns'}</span></div>
          <div className="calendar-event-list">
            {[...items].sort((a, b) => a.start_date.localeCompare(b.start_date)).map((campaign) => (
              <article className="calendar-event" key={campaign.id}>
                <div className="calendar-date"><b>{new Date(`${campaign.start_date}T12:00:00`).getDate()}</b><span>{new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(`${campaign.start_date}T12:00:00`))}</span></div>
                <div className="calendar-event-copy"><Link to={`/app/campaigns/${campaign.id}`}>{campaign.name} <ArrowRight size={13} /></Link><span>{campaign.platform} · {campaign.start_date} to {campaign.end_date}</span></div>
                <StatusBadge status={campaign.status} />
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const { records, loading } = useRecords<Campaign>('campaigns');
  const campaign = records.find((item) => item.id === campaignId);
  if (loading) return <div className="page-content"><div className="loading-state"><span className="loading-spinner" />Loading campaign…</div></div>;
  if (!campaign) return <div className="page-content"><PageHeader title="Campaign not found" description="It may have been deleted or does not belong to this workspace." /><Link to="/app/campaigns" className="button button-outline"><ArrowRight size={15} /> Back to campaigns</Link></div>;
  return (
    <div className="page-content">
      <PageHeader eyebrow="CAMPAIGN DETAILS" title={campaign.name} description={campaign.description || campaign.objective} action={<StatusBadge status={campaign.status} />} />
      <div className="campaign-detail-grid">
        <section className="panel detail-main">
          <h2>Campaign overview</h2>
          <dl className="detail-list">
            <Detail label="Objective" value={campaign.objective} />
            <Detail label="Platform" value={campaign.platform} />
            <Detail label="Target audience" value={campaign.target_audience || 'Not specified'} />
            <Detail label="Timeline" value={`${campaign.start_date} – ${campaign.end_date}`} />
            <Detail label="Budget" value={campaign.budget.toLocaleString()} />
            <Detail label="Offer" value={campaign.promotional_offer || 'No offer attached'} />
          </dl>
        </section>
        <section className="panel detail-side">
          <span className="stat-icon icon-lilac"><CalendarDays size={18} /></span>
          <h2>Track real results</h2>
          <p>Enter manually measured results to see how this campaign is performing. We don’t import social analytics automatically.</p>
          <Link className="button button-outline" to={`/app/analytics?campaign=${campaign.id}`}>Add campaign results <ArrowRight size={15} /></Link>
        </section>
      </div>
    </div>
  );
}

function StatusMenu({ campaign, onChange }: { campaign: Campaign; onChange: (campaign: Campaign, status: CampaignStatus) => void }) {
  return (
    <label className="status-select" aria-label={`Change ${campaign.name} status`}>
      <select value={campaign.status} onChange={(event) => onChange(campaign, event.target.value as CampaignStatus)}>
        <option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option>
      </select>
    </label>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}

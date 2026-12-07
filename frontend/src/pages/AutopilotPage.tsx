import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Check, Compass, Save, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { DemoBadge, ErrorState, PageHeader } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import { createCampaignStrategy } from '../services/api';
import type { BusinessProfile, Campaign, CampaignStrategy } from '../types';

const platformChoices = ['Instagram', 'Facebook', 'WhatsApp', 'LinkedIn', 'X'] as const;
const strategySchema = z.object({
  product_name: z.string().min(1, 'Add a product or service name.'),
  product_description: z.string().min(10, 'Add a little more detail.'),
  price: z.string().optional(),
  category: z.string().min(1, 'Choose a business category.'),
  location: z.string().min(2, 'Add a location.'),
  budget: z.coerce.number().min(0, 'Budget cannot be negative.'),
  duration_days: z.coerce.number().int().min(1).max(365),
  objective: z.string().min(1),
  platforms: z.array(z.enum(platformChoices)).min(1, 'Choose at least one platform.'),
  target_audience: z.string().optional(),
});
type StrategyFormInput = z.input<typeof strategySchema>;
type StrategyFormValues = z.output<typeof strategySchema>;

export function AutopilotPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const businesses = useRecords<BusinessProfile>('businesses');
  const campaigns = useRecords<Campaign>('campaigns');
  const profile = businesses.records.find((item) => item.id === 'profile');
  const [strategy, setStrategy] = useState<CampaignStrategy | null>(null);
  const [error, setError] = useState('');
  const form = useForm<StrategyFormInput, undefined, StrategyFormValues>({
    resolver: zodResolver(strategySchema),
    defaultValues: {
      product_name: '',
      product_description: '',
      price: '',
      category: profile?.category ?? '',
      location: profile?.location ?? '',
      budget: 200,
      duration_days: 14,
      objective: profile?.objective ?? 'Build local awareness',
      platforms: ['Instagram'],
      target_audience: profile?.targetCustomer ?? '',
    },
  });

  async function onSubmit(values: StrategyFormValues) {
    if (!user) return;
    setError('');
    try {
      setStrategy(await createCampaignStrategy({
        ...values,
        business_name: profile?.name,
      }, user));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The strategy could not be created.');
    }
  }

  async function saveCampaign() {
    if (!strategy) return;
    const values = form.getValues();
    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + Number(values.duration_days));
    try {
      await campaigns.save({
        id: crypto.randomUUID(),
        name: strategy.campaign_name,
        description: strategy.campaign_concept,
        objective: strategy.objective,
        start_date: start.toISOString().slice(0, 10),
        end_date: end.toISOString().slice(0, 10),
        budget: Number(values.budget),
        platform: values.platforms.join(', '),
        target_audience: strategy.target_audience,
        status: 'draft',
        promotional_offer: strategy.promotional_offer,
      });
      notify('Strategy saved as a campaign draft.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Campaign draft could not be saved.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="MARKETING AUTOPILOT" title="A plan, with you in the loop." description="Give us the basics. We’ll shape a strategy draft for you to review, edit, and make your own." />
      {error && <ErrorState message={error} />}
      <div className="autopilot-grid">
        <form className="panel studio-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="panel-heading"><div><p className="eyebrow">01 · Start with an idea</p><h2>What would you like to grow?</h2></div></div>
          <Field label="Product or service" error={form.formState.errors.product_name?.message}><input placeholder="e.g. A new seasonal menu" {...form.register('product_name')} /></Field>
          <Field label="Describe it" error={form.formState.errors.product_description?.message}><textarea rows={3} placeholder="What is it, and why might someone care?" {...form.register('product_description')} /></Field>
          <div className="form-two-col">
            <Field label="Category"><input placeholder={profile?.category || 'Your business category'} {...form.register('category')} /></Field>
            <Field label="Location"><input placeholder={profile?.location || 'City or neighborhood'} {...form.register('location')} /></Field>
          </div>
          <div className="form-two-col">
            <Field label="Price (optional)"><input {...form.register('price')} placeholder="$" /></Field>
            <Field label="Budget (your currency)"><input type="number" min="0" step="1" {...form.register('budget')} /></Field>
          </div>
          <div className="form-two-col">
            <Field label="Campaign duration (days)"><input type="number" min="1" max="365" {...form.register('duration_days')} /></Field>
            <Field label="Main objective">
              <select {...form.register('objective')}>
                <option>Build local awareness</option>
                <option>Increase store visits</option>
                <option>Grow online sales</option>
                <option>Promote a launch</option>
                <option>Build customer loyalty</option>
              </select>
            </Field>
          </div>
          <Field label="Platforms to consider">
            <div className="checkbox-grid">
              {platformChoices.map((platform) => (
                <label key={platform} className="checkbox-chip">
                  <input type="checkbox" value={platform} {...form.register('platforms')} />
                  <span>{platform}</span>
                </label>
              ))}
            </div>
            {form.formState.errors.platforms?.message && <small className="field-error">{form.formState.errors.platforms.message}</small>}
          </Field>
          <Field label="Target customer (optional)"><textarea rows={2} placeholder={profile?.targetCustomer || 'Describe who you hope to reach.'} {...form.register('target_audience')} /></Field>
          <button type="submit" className="button button-dark full-button" disabled={form.formState.isSubmitting}>
            <Sparkles size={16} /> {form.formState.isSubmitting ? 'Building a draft…' : 'Build my strategy'}
          </button>
        </form>
        <div className="strategy-column">
          {strategy ? (
            <article className="panel strategy-report">
              <div className="strategy-report-top"><span className="strategy-report-icon"><Compass size={18} /></span><DemoBadge mode={strategy.mode} /></div>
              <p className="eyebrow">YOUR CAMPAIGN CONCEPT</p>
              <h2>{strategy.campaign_name}</h2>
              <p className="strategy-objective">{strategy.objective}</p>
              <div className="hypothesis-alert"><Sparkles size={15} /><span>{strategy.generated_hypothesis_notice}</span></div>
              <StrategySection title="Audience hypothesis"><p>{strategy.target_audience}</p></StrategySection>
              <StrategySection title="Marketing angle"><p>{strategy.marketing_angle}</p></StrategySection>
              <StrategySection title="Campaign idea"><p>{strategy.campaign_concept}</p></StrategySection>
              <StrategySection title="Offer to consider"><p>{strategy.promotional_offer}</p></StrategySection>
              <StrategyList title="Content ideas" items={strategy.content_strategy} />
              <StrategyList title="A simple schedule" items={strategy.posting_schedule} />
              <StrategyList title="KPIs to track" items={strategy.kpis} />
              <div className="strategy-actions">
                <button type="button" className="button button-dark" onClick={() => void saveCampaign()}><Save size={15} /> Save as draft</button>
                <Link to="/app/campaigns" className="button button-outline">View planner <ArrowRight size={15} /></Link>
              </div>
            </article>
          ) : (
            <div className="panel strategy-placeholder">
              <div className="autopilot-orbit small"><div /><div /><div /><Sparkles size={19} /></div>
              <h2>Your campaign idea<br />will take shape here.</h2>
              <p>We’ll help with an audience hypothesis, a content direction, and a few clear things to measure.</p>
              <div className="placeholder-checks"><span><Check size={14} /> Strategy draft</span><span><Check size={14} /> Posting rhythm</span><span><Check size={14} /> Practical KPIs</span></div>
              <p className="form-footnote">Generated ideas are suggestions, not guaranteed outcomes or verified market data.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StrategySection({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="strategy-section"><span>{title}</span>{children}</div>;
}

function StrategyList({ title, items }: { title: string; items: string[] }) {
  return items.length ? (
    <div className="strategy-section">
      <span>{title}</span>
      <ul className="strategy-bullet-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  ) : null;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}

import { zodResolver } from '@hookform/resolvers/zod';
import { Bookmark, Gift, MapPin, Sparkles, Target, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { DemoBadge, ErrorState, PageHeader } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import { generateOffers, researchAudience } from '../services/api';
import type {
  AudienceGenerationResult,
  AudienceResearch,
  BusinessProfile,
  Campaign,
  Offer,
} from '../types';

const audienceSchema = z.object({
  category: z.string().min(1, 'Add a business category.'),
  product: z.string().min(1, 'Add a product or service.'),
  location: z.string().min(2, 'Add a location.'),
  price_range: z.string().optional(),
  business_description: z.string().min(15, 'Tell us a little more about the business.'),
});
type AudienceFormValues = z.infer<typeof audienceSchema>;

const offerSchema = z.object({
  product_name: z.string().min(1, 'Add a product name.'),
  product_price: z.coerce.number().gt(0, 'Price must be greater than zero.'),
  product_cost: z.union([z.literal(''), z.coerce.number().min(0)]).optional(),
  category: z.string().min(1, 'Add a business category.'),
  target_audience: z.string().min(3, 'Describe your target audience.'),
  objective: z.string().min(1, 'Choose an objective.'),
  budget: z.union([z.literal(''), z.coerce.number().min(0)]).optional(),
});
type OfferFormInput = z.input<typeof offerSchema>;
type OfferFormValues = z.output<typeof offerSchema>;

export function AudiencePage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const businesses = useRecords<BusinessProfile>('businesses');
  const savedResearch = useRecords<AudienceResearch>('audience_research');
  const profile = businesses.records.find((record) => record.id === 'profile');
  const [research, setResearch] = useState<AudienceGenerationResult | null>(null);
  const [error, setError] = useState('');
  const form = useForm<AudienceFormValues>({
    resolver: zodResolver(audienceSchema),
    defaultValues: {
      category: profile?.category ?? '',
      product: '',
      location: profile?.location ?? '',
      price_range: '',
      business_description: profile?.description ?? '',
    },
  });

  async function onSubmit(values: AudienceFormValues) {
    if (!user) return;
    setError('');
    try {
      setResearch(await researchAudience(values, user));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Audience ideas could not be generated.');
    }
  }

  async function saveResearchResult() {
    if (!research) return;
    const values = form.getValues();
    try {
      await savedResearch.save({
        ...research,
        id: crypto.randomUUID(),
        product: values.product,
        location: values.location,
      });
      notify('Audience research saved.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Research could not be saved.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="CUSTOMER INTELLIGENCE" title="Get curious about your customers." description="Explore possible audiences and what might matter to them. These are AI-generated hypotheses, not verified customer data." />
      {error && <ErrorState message={error} />}
      <div className="research-layout">
        <form className="panel research-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="panel-heading"><div><p className="eyebrow">01 · Your business context</p><h2>Start with what you know</h2></div><span className="panel-icon icon-sage"><Target size={17} /></span></div>
          <Field label="Business category" error={form.formState.errors.category?.message}><input placeholder={profile?.category || 'e.g. Independent café'} {...form.register('category')} /></Field>
          <Field label="Product or service" error={form.formState.errors.product?.message}><input placeholder="What are you exploring?" {...form.register('product')} /></Field>
          <div className="form-two-col">
            <Field label="Location" error={form.formState.errors.location?.message}><input placeholder={profile?.location || 'City or neighborhood'} {...form.register('location')} /></Field>
            <Field label="Typical price range"><input placeholder="Optional" {...form.register('price_range')} /></Field>
          </div>
          <Field label="Tell us what makes the business special" error={form.formState.errors.business_description?.message}><textarea rows={4} placeholder="What do you offer, and what customer need does it help with?" {...form.register('business_description')} /></Field>
          <button type="submit" className="button button-dark full-button" disabled={form.formState.isSubmitting}><Sparkles size={16} /> {form.formState.isSubmitting ? 'Exploring audience ideas…' : 'Explore potential audiences'}</button>
          <p className="form-footnote">We do not access private customer records or demographic databases.</p>
        </form>

        <section className="panel research-results">
          <div className="panel-heading"><div><p className="eyebrow">02 · Possibilities to explore</p><h2>Potential customer groups</h2></div>{research && <DemoBadge mode={research.mode} />}</div>
          {research ? (
            <div className="audience-result-content">
              <div className="hypothesis-alert"><Sparkles size={15} /><span>{research.notice}</span></div>
              {research.segments.length ? research.segments.map((segment) => (
                <article className="persona-card" key={segment.name}>
                  <div className="persona-card-heading"><span className="persona-icon"><UsersRound size={17} /></span><div><h3>{segment.name}</h3><span><MapPin size={12} /> Potential segment · {form.getValues('location')}</span></div></div>
                  {segment.estimated_age_range && <p className="persona-age">Possible age range: {segment.estimated_age_range} · hypothesis only</p>}
                  <div className="persona-tags">{segment.interests.map((tag) => <span key={tag}>{tag}</span>)}</div>
                  <div className="persona-details">
                    <PersonaDetail title="Potential needs" values={segment.needs} />
                    <PersonaDetail title="What may motivate them" values={segment.buying_motivations} />
                    <PersonaDetail title="Possible pain points" values={segment.pain_points} />
                    <PersonaDetail title="Platforms to consider" values={segment.preferred_platforms} />
                  </div>
                  <div className="persona-message"><span>MESSAGE TO EXPLORE</span><p>{segment.suggested_message}</p></div>
                  <p className="persona-offer"><b>Offer idea:</b> {segment.recommended_offer}</p>
                </article>
              )) : (
                <div className="empty-state compact-empty"><span className="empty-state-icon"><UsersRound size={20} /></span><h3>No segment suggestions were returned.</h3><p>Try adding more detail or configure Gemini for tailored ideas.</p></div>
              )}
              {research.segments.length > 0 && <button type="button" className="button button-outline" onClick={() => void saveResearchResult()}><Bookmark size={15} /> Save this research</button>}
            </div>
          ) : (
            <div className="research-placeholder"><div className="placeholder-audience-icons"><span><UsersRound size={20} /></span><span><UsersRound size={20} /></span><span><UsersRound size={20} /></span></div><h3>There’s more than one way to find your people.</h3><p>Share your product and location to brainstorm a few audience hypotheses—then validate them with what you learn from real customers.</p></div>
          )}
        </section>
      </div>
      {savedResearch.records.length > 0 && <p className="saved-record-note">{savedResearch.records.length} saved audience {savedResearch.records.length === 1 ? 'exploration' : 'explorations'} in your library.</p>}
      {savedResearch.records.length > 0 && (
        <div className="saved-research-list">
          {savedResearch.records.slice(0, 4).map((saved) => (
            <button type="button" key={saved.id} onClick={() => setResearch(saved)}>
              <span>{saved.product}</span><small>{saved.location}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function OffersPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const businesses = useRecords<BusinessProfile>('businesses');
  const savedOffers = useRecords<Offer>('offers');
  const campaigns = useRecords<Campaign>('campaigns');
  const profile = businesses.records.find((record) => record.id === 'profile');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [mode, setMode] = useState<'live' | 'demo' | null>(null);
  const [associatedCampaignId, setAssociatedCampaignId] = useState('');
  const [error, setError] = useState('');
  const form = useForm<OfferFormInput, undefined, OfferFormValues>({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      product_name: '',
      product_price: undefined,
      product_cost: '',
      category: profile?.category ?? '',
      target_audience: profile?.targetCustomer ?? '',
      objective: profile?.objective ?? 'Encourage first purchase',
      budget: '',
    },
  });

  async function onSubmit(values: OfferFormValues) {
    if (!user) return;
    setError('');
    try {
      const result = await generateOffers({
        product_name: values.product_name,
        product_price: values.product_price,
        product_cost: typeof values.product_cost === 'number' ? values.product_cost : undefined,
        category: values.category,
        target_audience: values.target_audience,
        objective: values.objective,
        budget: typeof values.budget === 'number' ? values.budget : undefined,
      }, user);
      setOffers(result.offers.map((offer) => ({
        ...offer,
        id: crypto.randomUUID(),
        mode: result.mode,
      })));
      setMode(result.mode);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Offer ideas could not be generated.');
    }
  }

  async function saveOffer(offer: Offer) {
    try {
      await savedOffers.save({
        ...offer,
        id: crypto.randomUUID(),
        mode: mode ?? 'demo',
        associatedCampaignId: associatedCampaignId || undefined,
      });
      notify('Offer saved to your workspace.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Offer could not be saved.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="AI OFFER GENERATOR" title="Make an offer with care." description="Explore promotional ideas, understand the trade-offs, and check the numbers before you publish." />
      {error && <ErrorState message={error} />}
      <div className="offers-layout">
        <form className="panel studio-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="panel-heading"><div><p className="eyebrow">01 · Offer context</p><h2>Know your numbers first</h2></div><span className="panel-icon icon-peach"><Gift size={17} /></span></div>
          <Field label="Product or service" error={form.formState.errors.product_name?.message}><input placeholder="e.g. Weekend brunch for two" {...form.register('product_name')} /></Field>
          <div className="form-two-col">
            <Field label="Customer price" error={form.formState.errors.product_price?.message}><input type="number" step="0.01" min="0.01" placeholder="0.00" {...form.register('product_price')} /></Field>
            <Field label="Your product cost (optional)"><input type="number" step="0.01" min="0" placeholder="Add cost to estimate margin" {...form.register('product_cost')} /></Field>
          </div>
          <Field label="Business category" error={form.formState.errors.category?.message}><input placeholder={profile?.category || 'Café, retail, wellness…'} {...form.register('category')} /></Field>
          <Field label="Who is this offer for?" error={form.formState.errors.target_audience?.message}><textarea rows={2} placeholder="Describe the customers you hope to reach." {...form.register('target_audience')} /></Field>
          <div className="form-two-col">
            <Field label="Marketing objective"><select {...form.register('objective')}><option>Encourage first purchase</option><option>Increase repeat visits</option><option>Promote a seasonal product</option><option>Build customer loyalty</option><option>Increase average order value</option></select></Field>
            <Field label="Promotion budget (optional)"><input type="number" min="0" step="1" placeholder="0" {...form.register('budget')} /></Field>
          </div>
          <button type="submit" className="button button-dark full-button" disabled={form.formState.isSubmitting}><Gift size={16} /> {form.formState.isSubmitting ? 'Thinking through options…' : 'Generate offer ideas'}</button>
          <p className="form-footnote">We won’t call a discount financially safe without cost information.</p>
        </form>

        <section className="offers-results">
          {offers.length ? (
            <>
              <div className="results-heading"><div><p className="eyebrow">02 · Choices to consider</p><h2>Promotions worth exploring</h2></div>{mode && <DemoBadge mode={mode} />}</div>
              {campaigns.records.length > 0 && (
                <label className="offer-campaign-link"><span>Optional: attach an offer to a campaign</span><select value={associatedCampaignId} onChange={(event) => setAssociatedCampaignId(event.target.value)}><option value="">No campaign</option>{campaigns.records.map((campaign) => <option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</select></label>
              )}
              {offers.map((offer, index) => (
                <article className="offer-card" key={`${offer.title}-${index}`}>
                  <div className="offer-card-top"><span className="offer-number">0{index + 1}</span><button type="button" className="save-icon-button" aria-label={`Save ${offer.title}`} onClick={() => void saveOffer(offer)}><Bookmark size={16} /></button></div>
                  <h3>{offer.title}</h3>
                  <p className="offer-mechanic">{offer.mechanic}</p>
                  <OfferLine title="Why it may work" content={offer.why_it_may_work} />
                  <OfferLine title="Potential benefit" content={offer.benefit} />
                  <OfferLine title="Suggested duration" content={offer.duration} />
                  {offer.resulting_gross_margin_percent !== null && offer.resulting_gross_margin_percent !== undefined && (
                    <div className={`margin-indicator ${offer.resulting_gross_margin_percent < 20 ? 'margin-warning' : ''}`}>
                      Estimated gross margin{offer.discount_percent ? ` after ${offer.discount_percent}% discount` : ' at the supplied price'}: <b>{offer.resulting_gross_margin_percent.toFixed(1)}%</b>
                    </div>
                  )}
                  {offer.margin_warning && <div className="margin-warning-box">{offer.margin_warning}</div>}
                  {offer.risks.length > 0 && <div className="offer-risks"><b>Things to check</b><ul>{offer.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul></div>}
                </article>
              ))}
            </>
          ) : (
            <div className="panel offer-placeholder"><span className="empty-state-icon"><Gift size={21} /></span><h3>A thoughtful offer starts with your costs.</h3><p>Share a product price and, if you know it, the cost to serve. We’ll show possible benefits and risks before you choose.</p></div>
          )}
        </section>
      </div>
      {savedOffers.records.length > 0 && <p className="saved-record-note">{savedOffers.records.length} saved {savedOffers.records.length === 1 ? 'offer' : 'offers'}.</p>}
    </div>
  );
}

function PersonaDetail({ title, values }: { title: string; values: string[] }) {
  return <div><b>{title}</b><p>{values.length ? values.join(' · ') : 'Not specified'}</p></div>;
}

function OfferLine({ title, content }: { title: string; content: string }) {
  return <div className="offer-line"><span>{title}</span><p>{content}</p></div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}


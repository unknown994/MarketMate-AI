import { zodResolver } from '@hookform/resolvers/zod';
import { Clipboard, RefreshCw, Save, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { DemoBadge, ErrorState, PageHeader } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import { generateContent } from '../services/api';
import type { BusinessProfile, ContentGenerationInput, ContentGenerationResult, GeneratedContent } from '../types';

const platforms = ['Instagram', 'Facebook', 'WhatsApp', 'LinkedIn', 'X'] as const;
const tones = ['Professional', 'Friendly', 'Funny', 'Persuasive', 'Luxury', 'Casual', 'Informative'] as const;
const contentTypes = [
  'Social media caption',
  'Promotional advertisement',
  'Product description',
  'Reel script',
  'Story content',
  'WhatsApp message',
  'Festival promotion',
  'Product launch',
  'Special offer',
] as const;

const contentSchema = z.object({
  product_name: z.string().min(1, 'Add a product or service name.'),
  product_description: z.string().min(10, 'Add a little more detail about your offer.').max(1200),
  price: z.string().optional(),
  category: z.string().min(1, 'Choose a business category.'),
  target_audience: z.string().min(3, 'Describe who you want to reach.'),
  platform: z.enum(platforms),
  content_type: z.string().min(1),
  tone: z.enum(tones),
  language: z.string().min(1),
  objective: z.string().min(1, 'Choose a campaign objective.'),
  instructions: z.string().max(1000).optional(),
});

type ContentFormValues = z.infer<typeof contentSchema>;

export function ContentStudioPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const businesses = useRecords<BusinessProfile>('businesses');
  const savedContent = useRecords<GeneratedContent>('generated_content');
  const profile = businesses.records.find((record) => record.id === 'profile');
  const [result, setResult] = useState<ContentGenerationResult | null>(null);
  const [error, setError] = useState('');
  const form = useForm<ContentFormValues>({
    resolver: zodResolver(contentSchema),
    defaultValues: {
      product_name: '',
      product_description: '',
      price: '',
      category: profile?.category ?? '',
      target_audience: profile?.targetCustomer ?? '',
      platform: 'Instagram',
      content_type: 'Social media caption',
      tone: 'Friendly',
      language: 'English',
      objective: profile?.objective ?? 'Build local awareness',
      instructions: '',
    },
  });

  async function onSubmit(values: ContentFormValues) {
    if (!user) return;
    setError('');
    setResult(null);
    try {
      const input: ContentGenerationInput = {
        ...values,
        business_name: profile?.name,
      };
      setResult(await generateContent(input, user));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Content could not be generated.');
    }
  }

  async function copyContent() {
    if (!result) return;
    const text = `${result.primary_content}\n\n${result.hashtags.join(' ')}\n\n${result.suggested_cta}`;
    try {
      await navigator.clipboard.writeText(text);
      notify('Content copied to your clipboard.');
    } catch {
      notify('Clipboard access is unavailable in this browser.', 'error');
    }
  }

  async function saveContent() {
    if (!result) return;
    try {
      await savedContent.save({
        id: crypto.randomUUID(),
        title: form.getValues('product_name'),
        platform: form.getValues('platform'),
        contentType: form.getValues('content_type'),
        primaryContent: result.primary_content,
        alternatives: result.alternatives,
        hashtags: result.hashtags,
        suggestedCta: result.suggested_cta,
        postingStrategy: result.posting_strategy,
        mode: result.mode,
      });
      notify('Content saved to your library.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Content could not be saved.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="AI CONTENT STUDIO" title="Say it your way." description="Turn your product details into thoughtful content, ready for your review." />
      {profile && <div className="context-note"><Sparkles size={15} /> Using your <b>{profile.name}</b> business profile for context.</div>}
      {error && <ErrorState message={error} />}
      <div className="studio-grid">
        <form className="panel studio-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="panel-heading"><div><p className="eyebrow">01 · A few details</p><h2>Tell us what you’re sharing</h2></div></div>
          <Field label="Product or service" error={form.formState.errors.product_name?.message}>
            <input placeholder="e.g. Our new oat-milk latte" {...form.register('product_name')} />
          </Field>
          <Field label="What makes it useful?" error={form.formState.errors.product_description?.message}>
            <textarea rows={3} placeholder="Share the details customers would want to know." {...form.register('product_description')} />
          </Field>
          <div className="form-two-col">
            <Field label="Price (optional)"><input placeholder="$12" {...form.register('price')} /></Field>
            <Field label="Business category" error={form.formState.errors.category?.message}>
              <input placeholder="Café, beauty, retail…" {...form.register('category')} />
            </Field>
          </div>
          <Field label="Who do you hope to reach?" error={form.formState.errors.target_audience?.message}>
            <input placeholder="e.g. Nearby coffee lovers looking for a quiet place" {...form.register('target_audience')} />
          </Field>
          <div className="form-two-col">
            <Field label="Platform">
              <select {...form.register('platform')}>{platforms.map((platform) => <option key={platform}>{platform}</option>)}</select>
            </Field>
            <Field label="Content type">
              <select {...form.register('content_type')}>{contentTypes.map((type) => <option key={type}>{type}</option>)}</select>
            </Field>
          </div>
          <div className="form-two-col">
            <Field label="Tone">
              <select {...form.register('tone')}>{tones.map((tone) => <option key={tone}>{tone}</option>)}</select>
            </Field>
            <Field label="Language"><input {...form.register('language')} /></Field>
          </div>
          <Field label="Campaign objective" error={form.formState.errors.objective?.message}>
            <select {...form.register('objective')}>
              <option>Build local awareness</option>
              <option>Promote a product or service</option>
              <option>Encourage store visits</option>
              <option>Grow online sales</option>
              <option>Build customer loyalty</option>
            </select>
          </Field>
          <Field label="Anything else we should know?">
            <textarea rows={2} placeholder="Optional details, seasonal context, or words to avoid." {...form.register('instructions')} />
          </Field>
          <button type="submit" className="button button-dark full-button" disabled={form.formState.isSubmitting}>
            <Sparkles size={16} /> {form.formState.isSubmitting ? 'Creating your draft…' : 'Generate content'}
          </button>
          <p className="form-footnote">AI drafts can be inaccurate. Review every claim before publishing.</p>
        </form>

        <div className="panel result-panel">
          <div className="panel-heading"><div><p className="eyebrow">02 · Your first draft</p><h2>Made for your next post</h2></div>{result && <DemoBadge mode={result.mode} />}</div>
          {result ? (
            <div className="generation-result">
              <div className="generated-copy"><span className="result-label">MAIN CONTENT</span><p>{result.primary_content}</p></div>
              {result.alternatives.length > 0 && (
                <div className="alternative-copy"><span className="result-label">ANOTHER WAY TO SAY IT</span>{result.alternatives.map((alternative) => <p key={alternative}>{alternative}</p>)}</div>
              )}
              {result.hashtags.length > 0 && <div className="hashtag-list">{result.hashtags.map((tag) => <span key={tag}>{tag.startsWith('#') ? tag : `#${tag}`}</span>)}</div>}
              <div className="strategy-note"><span className="result-label">A POSTING THOUGHT</span><p>{result.posting_strategy}</p></div>
              <div className="result-actions">
                <button type="button" className="button button-outline" onClick={() => void copyContent()}><Clipboard size={15} /> Copy</button>
                <button type="button" className="button button-outline" onClick={() => void saveContent()}><Save size={15} /> Save draft</button>
                <button type="button" className="button button-muted" onClick={form.handleSubmit(onSubmit)} disabled={form.formState.isSubmitting}><RefreshCw size={15} /> Regenerate</button>
              </div>
            </div>
          ) : (
            <div className="result-placeholder">
              <span className="result-sparkle"><Sparkles size={21} /></span>
              <h3>A good idea starts with a few details.</h3>
              <p>Fill in your product, who it’s for, and where you want to share it. Your draft will appear here.</p>
              <div className="placeholder-preview"><span /><span /><span /></div>
              <p className="form-footnote">Gemini key required for live generation. If it’s missing, the server returns a clearly labeled demo suggestion.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}

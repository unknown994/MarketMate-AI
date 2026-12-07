import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { useRecords } from '../hooks/useRecords';
import type { BusinessProfile } from '../types';
import { useToast } from '../components/ToastProvider';

const categories = [
  'Café or restaurant',
  'Retail shop',
  'Beauty or wellness',
  'Home services',
  'Freelancer or consultant',
  'Maker or artist',
  'Online business',
  'Other',
];

const onboardingSchema = z.object({
  name: z.string().min(2, 'Add your business name.').max(120),
  category: z.string().min(1, 'Choose a category.'),
  description: z.string().min(15, 'Tell us a little more about what you do.').max(1200),
  location: z.string().min(2, 'Add your business location.').max(160),
  website: z.string().max(200).optional(),
  instagram: z.string().max(100).optional(),
  facebook: z.string().max(150).optional(),
  email: z.string().email('Enter a valid business email.'),
  targetCustomer: z.string().min(5, 'Describe the customers you hope to reach.').max(500),
  objective: z.string().min(1, 'Choose a marketing goal.'),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const { records, loading, save } = useRecords<BusinessProfile>('businesses');
  const profile = records.find((record) => record.id === 'profile');
  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: '',
      category: '',
      description: '',
      location: '',
      website: '',
      instagram: '',
      facebook: '',
      email: user?.email ?? '',
      targetCustomer: '',
      objective: '',
    },
  });

  useEffect(() => {
    if (!profile) return;
    form.reset({
      name: profile.name,
      category: profile.category,
      description: profile.description,
      location: profile.location,
      website: profile.website ?? '',
      instagram: profile.instagram ?? '',
      facebook: profile.facebook ?? '',
      email: profile.email,
      targetCustomer: profile.targetCustomer,
      objective: profile.objective,
    });
  }, [profile, form]);

  async function onSubmit(values: OnboardingValues) {
    if (!user) return;
    try {
      await save({ ...values, id: 'profile' } as BusinessProfile);
      notify('Business profile saved.');
      navigate('/app', { replace: true });
    } catch (reason) {
      form.setError('root', {
        message: reason instanceof Error ? reason.message : 'Could not save your profile.',
      });
    }
  }

  return (
    <main className="onboarding-page">
      <header className="onboarding-header">
        <Link className="landing-brand" to="/"><span className="brand-mark"><Sparkles size={15} /></span><span>MarketMate <b>AI</b></span></Link>
        <span className="onboarding-progress"><span>STEP 1 OF 1</span><i><b /></i></span>
        <Link to="/app" className="skip-link">Save for later <ArrowUpRight size={14} /></Link>
      </header>
      <section className="onboarding-content">
        <div className="onboarding-heading">
          <span className="onboarding-icon"><Sparkles size={20} /></span>
          <p className="eyebrow">Let’s make this yours</p>
          <h1>Tell us about<br />your business.</h1>
          <p>A few details help us keep every idea relevant to what you do.</p>
        </div>
        <form className="onboarding-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="form-section-label"><span>01</span><div><b>The basics</b><small>What do you do and where?</small></div></div>
          <div className="form-two-col">
            <Field label="Business name" error={form.formState.errors.name?.message}><input placeholder="e.g. Juniper Coffee" {...form.register('name')} /></Field>
            <Field label="Business category" error={form.formState.errors.category?.message}>
              <select {...form.register('category')}>
                <option value="">Choose a category</option>
                {categories.map((category) => <option value={category} key={category}>{category}</option>)}
              </select>
            </Field>
          </div>
          <Field label="What does your business offer?" error={form.formState.errors.description?.message}>
            <textarea rows={3} placeholder="Share what makes your products or services useful to your customers." {...form.register('description')} />
          </Field>
          <div className="form-two-col">
            <Field label="Business location" error={form.formState.errors.location?.message}><input placeholder="City, neighborhood, or region" {...form.register('location')} /></Field>
            <Field label="Business email" error={form.formState.errors.email?.message}><input type="email" placeholder="hello@yourbusiness.com" {...form.register('email')} /></Field>
          </div>

          <div className="form-section-label"><span>02</span><div><b>Your customers</b><small>Who would you like to reach?</small></div></div>
          <Field label="Describe your target customer" error={form.formState.errors.targetCustomer?.message}>
            <textarea rows={2} placeholder="What are they looking for? What matters to them?" {...form.register('targetCustomer')} />
          </Field>
          <Field label="Your main marketing goal" error={form.formState.errors.objective?.message}>
            <select {...form.register('objective')}>
              <option value="">Choose your main goal</option>
              <option value="Build local awareness">Build local awareness</option>
              <option value="Increase store visits">Increase store visits</option>
              <option value="Promote a product or service">Promote a product or service</option>
              <option value="Grow online sales">Grow online sales</option>
              <option value="Build customer loyalty">Build customer loyalty</option>
            </select>
          </Field>

          <details className="optional-fields">
            <summary><span>Optional: website and social links</span><ArrowUpRight size={14} /></summary>
            <div className="form-two-col">
              <Field label="Website"><input type="url" placeholder="https://" {...form.register('website')} /></Field>
              <Field label="Instagram handle"><input placeholder="@yourbusiness" {...form.register('instagram')} /></Field>
              <Field label="Facebook page"><input placeholder="facebook.com/yourbusiness" {...form.register('facebook')} /></Field>
            </div>
          </details>

          {form.formState.errors.root?.message && <div className="form-error">{form.formState.errors.root.message}</div>}
          <div className="onboarding-submit-row">
            <span><Check size={14} /> You can edit these details any time</span>
            <button type="submit" className="button button-dark" disabled={form.formState.isSubmitting || loading}>
              {form.formState.isSubmitting ? 'Saving…' : 'Save and continue'} <ArrowRight size={15} />
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

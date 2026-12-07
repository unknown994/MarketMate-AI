import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  Check,
  Clipboard,
  Edit3,
  LockKeyhole,
  Search,
  Settings,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { ErrorState, PageHeader, StatusBadge } from '../components/PageParts';
import { useToast } from '../components/ToastProvider';
import { useRecords } from '../hooks/useRecords';
import { firebaseAuth } from '../lib/firebase';
import { deleteAccount } from '../services/api';
import { clearUserRecords } from '../services/records';
import type { BusinessProfile, Campaign, GeneratedContent } from '../types';

export function LibraryPage() {
  const { records, loading, error, save, remove } = useRecords<GeneratedContent>('generated_content');
  const campaigns = useRecords<Campaign>('campaigns');
  const { notify } = useToast();
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const filtered = useMemo(() => records.filter((item) => (
    (platform === 'all' || item.platform === platform)
    && `${item.title} ${item.primaryContent} ${item.contentType}`.toLowerCase().includes(search.toLowerCase())
  )), [records, platform, search]);
  const platforms = Array.from(new Set(records.map((record) => record.platform)));

  async function copy(item: GeneratedContent) {
    try {
      await navigator.clipboard.writeText(`${item.primaryContent}\n\n${item.hashtags.join(' ')}`);
      notify('Content copied.');
    } catch {
      notify('Clipboard access is unavailable in this browser.', 'error');
    }
  }

  async function saveEdit(item: GeneratedContent) {
    try {
      await save({ ...item, primaryContent: draft });
      setEditing(null);
      notify('Content updated.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Content could not be updated.', 'error');
    }
  }

  async function associate(item: GeneratedContent, campaignId: string) {
    try {
      await save({ ...item, associatedCampaignId: campaignId || undefined });
      notify(campaignId ? 'Campaign linked to this content.' : 'Campaign link removed.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Campaign could not be linked.', 'error');
    }
  }

  async function removeItem(item: GeneratedContent) {
    if (!window.confirm(`Delete “${item.title}” from your library?`)) return;
    try {
      await remove(item.id);
      notify('Content deleted.');
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : 'Content could not be deleted.', 'error');
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="CONTENT LIBRARY" title="Keep your best ideas close." description="Search, edit, copy, and organize the content you’ve saved." action={<Link className="button button-dark" to="/app/content"><Bookmark size={15} /> Create content</Link>} />
      {error && <ErrorState message={error} />}
      <div className="library-toolbar">
        <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search saved content" aria-label="Search saved content" /></label>
        <select aria-label="Filter content by platform" value={platform} onChange={(event) => setPlatform(event.target.value)}><option value="all">All platforms</option>{platforms.map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      {loading ? <div className="loading-state"><span className="loading-spinner" />Loading your library…</div> : filtered.length ? (
        <div className="library-grid">
          {filtered.map((item) => {
            const linkedCampaign = campaigns.records.find((campaign) => campaign.id === item.associatedCampaignId);
            return (
              <article className="library-card" key={item.id}>
                <div className="library-card-top"><span className="library-content-type">{item.contentType}</span><StatusBadge status={item.platform.toLowerCase()} /><button type="button" className="icon-button" aria-label={`Delete ${item.title}`} onClick={() => void removeItem(item)}><Trash2 size={15} /></button></div>
                <h2>{item.title}</h2>
                {editing === item.id ? (
                  <>
                    <textarea className="library-edit-area" rows={6} value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Edit content" />
                    <div className="form-actions"><button type="button" className="button button-muted" onClick={() => setEditing(null)}>Cancel</button><button type="button" className="button button-dark" onClick={() => void saveEdit(item)}><Check size={14} /> Save edit</button></div>
                  </>
                ) : <p className="library-copy">{item.primaryContent}</p>}
                {item.hashtags.length > 0 && <div className="hashtag-list">{item.hashtags.map((tag) => <span key={tag}>{tag.startsWith('#') ? tag : `#${tag}`}</span>)}</div>}
                <div className="library-meta-row"><span>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Date not recorded'}</span><select aria-label={`Link ${item.title} to a campaign`} value={item.associatedCampaignId ?? ''} onChange={(event) => void associate(item, event.target.value)}><option value="">No campaign</option>{campaigns.records.map((campaign) => <option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</select></div>
                {linkedCampaign && <span className="linked-campaign-label"><BriefcaseBusiness size={12} /> {linkedCampaign.name}</span>}
                <div className="library-card-actions">
                  {editing !== item.id && <button type="button" className="button button-outline" onClick={() => { setEditing(item.id); setDraft(item.primaryContent); }}><Edit3 size={14} /> Edit</button>}
                  <button type="button" className="button button-muted" onClick={() => void copy(item)}><Clipboard size={14} /> Copy</button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="panel library-empty"><div className="empty-state"><span className="empty-state-icon"><Bookmark size={21} /></span><h3>{search ? 'Nothing matches that search.' : 'Your library is ready for its first idea.'}</h3><p>{search ? 'Try another phrase or platform.' : 'Save content drafts to keep them organized and ready to edit.'}</p>{!search && <Link to="/app/content" className="button button-dark">Generate your first draft <ArrowRight size={14} /></Link>}</div></div>
      )}
    </div>
  );
}

const profileSchema = z.object({
  name: z.string().min(2, 'Business name is required.'),
  category: z.string().min(1, 'Choose a category.'),
  description: z.string().min(15, 'Add a little more detail.'),
  location: z.string().min(2, 'Location is required.'),
  website: z.string().optional(),
  instagram: z.string().optional(),
  facebook: z.string().optional(),
  email: z.string().email('Enter a valid business email.'),
  targetCustomer: z.string().min(5, 'Describe your customers.'),
  objective: z.string().min(1, 'Choose an objective.'),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(6, 'Enter your current password.'),
  newPassword: z.string().min(8, 'Use at least 8 characters.'),
  confirmPassword: z.string().min(8, 'Confirm your new password.'),
}).refine((value) => value.newPassword === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Your passwords do not match.',
});
type PasswordValues = z.infer<typeof passwordSchema>;

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const businesses = useRecords<BusinessProfile>('businesses');
  const profile = businesses.records.find((record) => record.id === 'profile');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(localStorage.getItem('marketmate.notifications') === 'true');

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: profile ? {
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
    } : undefined,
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
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function saveProfile(values: ProfileValues) {
    try {
      await businesses.save({ ...values, id: 'profile' });
      notify('Business profile updated.');
    } catch (reason) {
      profileForm.setError('root', { message: reason instanceof Error ? reason.message : 'Profile could not be saved.' });
    }
  }

  async function changePassword(values: PasswordValues) {
    if (!firebaseAuth?.currentUser?.email) {
      passwordForm.setError('root', { message: 'Password management requires a Firebase account.' });
      return;
    }
    try {
      const credential = EmailAuthProvider.credential(firebaseAuth.currentUser.email, values.currentPassword);
      await reauthenticateWithCredential(firebaseAuth.currentUser, credential);
      await updatePassword(firebaseAuth.currentUser, values.newPassword);
      passwordForm.reset();
      notify('Password updated.');
    } catch (reason) {
      const message = reason instanceof Error && reason.message.includes('auth/invalid-credential')
        ? 'Your current password is incorrect.'
        : reason instanceof Error && reason.message.includes('auth/requires-recent-login')
          ? 'Please sign out and sign in again before changing your password.'
          : reason instanceof Error ? reason.message : 'Password could not be updated.';
      passwordForm.setError('root', { message });
    }
  }

  async function deleteUserAccount() {
    if (!user || deleteConfirmation !== 'DELETE') return;
    setDeleteError('');
    try {
      if (user.isDemo) {
        await clearUserRecords(user);
      } else {
        await deleteAccount(user);
      }
      await signOut();
      notify('Your account data was deleted.');
      navigate('/', { replace: true });
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : 'Account could not be deleted.');
    }
  }

  function toggleNotifications(checked: boolean) {
    setNotificationsEnabled(checked);
    localStorage.setItem('marketmate.notifications', String(checked));
    notify(checked ? 'Preference saved.' : 'Preference saved.');
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="SETTINGS" title="Your workspace, your way." description="Update your business profile, account preferences, and saved data." />
      {businesses.error && <ErrorState message={businesses.error} />}
      <section className="panel settings-panel" id="business-profile">
        <div className="settings-section-heading"><span className="settings-section-icon"><BriefcaseBusiness size={17} /></span><div><h2>Business profile</h2><p>Keep your business context current for more useful ideas.</p></div></div>
        <form className="settings-form" onSubmit={profileForm.handleSubmit(saveProfile)} noValidate>
          <div className="form-two-col">
            <Field label="Business name" error={profileForm.formState.errors.name?.message}><input {...profileForm.register('name')} /></Field>
            <Field label="Category" error={profileForm.formState.errors.category?.message}><input {...profileForm.register('category')} /></Field>
          </div>
          <Field label="Business description" error={profileForm.formState.errors.description?.message}><textarea rows={3} {...profileForm.register('description')} /></Field>
          <div className="form-two-col">
            <Field label="Location"><input {...profileForm.register('location')} /></Field>
            <Field label="Business email"><input type="email" {...profileForm.register('email')} /></Field>
          </div>
          <Field label="Target customers"><textarea rows={2} {...profileForm.register('targetCustomer')} /></Field>
          <Field label="Marketing objective"><input {...profileForm.register('objective')} /></Field>
          <details className="optional-fields"><summary>Website and social profiles</summary><div className="form-three-col"><Field label="Website"><input {...profileForm.register('website')} /></Field><Field label="Instagram"><input {...profileForm.register('instagram')} /></Field><Field label="Facebook"><input {...profileForm.register('facebook')} /></Field></div></details>
          {profileForm.formState.errors.root?.message && <ErrorState message={profileForm.formState.errors.root.message} />}
          <div className="form-actions"><Link to="/onboarding" className="button button-muted">Full onboarding form</Link><button type="submit" className="button button-dark" disabled={profileForm.formState.isSubmitting}>{profileForm.formState.isSubmitting ? 'Saving…' : 'Save profile'}</button></div>
        </form>
      </section>

      <section className="panel settings-panel">
        <div className="settings-section-heading"><span className="settings-section-icon"><UserRound size={17} /></span><div><h2>Personal account</h2><p>Signed in as {user?.email}. Account details are managed by Firebase when connected.</p></div></div>
        <div className="account-info-row"><span>Name</span><strong>{user?.displayName || 'Not set'}</strong></div>
        <div className="account-info-row"><span>Account email</span><strong>{user?.email}</strong></div>
      </section>

      <section className="panel settings-panel">
        <div className="settings-section-heading"><span className="settings-section-icon"><LockKeyhole size={17} /></span><div><h2>Password & security</h2><p>Use a unique password for your account.</p></div></div>
        {user?.isDemo ? <div className="settings-info-note">Password changes are unavailable in local demo mode. Connect Firebase to enable account security controls.</div> : (
          <form className="settings-form" onSubmit={passwordForm.handleSubmit(changePassword)} noValidate>
            <div className="form-three-col">
              <Field label="Current password" error={passwordForm.formState.errors.currentPassword?.message}><input type="password" autoComplete="current-password" {...passwordForm.register('currentPassword')} /></Field>
              <Field label="New password" error={passwordForm.formState.errors.newPassword?.message}><input type="password" autoComplete="new-password" {...passwordForm.register('newPassword')} /></Field>
              <Field label="Confirm new password" error={passwordForm.formState.errors.confirmPassword?.message}><input type="password" autoComplete="new-password" {...passwordForm.register('confirmPassword')} /></Field>
            </div>
            {passwordForm.formState.errors.root?.message && <ErrorState message={passwordForm.formState.errors.root.message} />}
            <div className="form-actions"><span /><button type="submit" className="button button-outline" disabled={passwordForm.formState.isSubmitting}>Update password</button></div>
          </form>
        )}
      </section>

      <section className="panel settings-panel">
        <div className="settings-section-heading"><span className="settings-section-icon"><Settings size={17} /></span><div><h2>Preferences</h2><p>Choose how this workspace keeps you informed.</p></div></div>
        <label className="preference-row"><span><b>Marketing tips and product updates</b><small>Preference is stored on this device.</small></span><input type="checkbox" checked={notificationsEnabled} onChange={(event) => toggleNotifications(event.target.checked)} /></label>
      </section>

      <section className="panel danger-panel">
        <div><h2>Delete your account</h2><p>This permanently removes your business profile, campaigns, content, and saved research.</p></div>
        <button type="button" className="button button-danger" onClick={() => { setDeleteOpen(true); setDeleteConfirmation(''); setDeleteError(''); }}><Trash2 size={15} /> Delete account</button>
      </section>
      {deleteOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description">
            <button type="button" className="icon-button modal-close" aria-label="Close dialog" onClick={() => setDeleteOpen(false)}><X size={17} /></button>
            <span className="danger-modal-icon"><Trash2 size={19} /></span>
            <h2 id="delete-title">Delete your MarketMate account?</h2>
            <p id="delete-description">This action cannot be undone. Your saved workspace data will be permanently deleted.</p>
            <label className="field"><span>Type DELETE to confirm</span><input value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} autoComplete="off" /></label>
            {deleteError && <ErrorState message={deleteError} />}
            <div className="form-actions"><button type="button" className="button button-muted" onClick={() => setDeleteOpen(false)}>Keep my account</button><button type="button" className="button button-danger" disabled={deleteConfirmation !== 'DELETE'} onClick={() => void deleteUserAccount()}>Delete permanently</button></div>
          </section>
        </div>
      )}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>;
}

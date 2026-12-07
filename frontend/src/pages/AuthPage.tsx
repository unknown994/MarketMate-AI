import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';

const signInSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Use at least 6 characters.'),
});

const registrationSchema = signInSchema.extend({
  password: z.string().min(8, 'Use at least 8 characters.'),
  name: z.string().min(2, 'Enter your name.').max(80),
  confirmPassword: z.string().min(8, 'Confirm your password.'),
}).refine((value) => value.password === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Your passwords do not match.',
});

const resetSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
});

type SignInValues = z.infer<typeof signInSchema>;
type RegistrationValues = z.infer<typeof registrationSchema>;
type ResetValues = z.infer<typeof resetSchema>;
type AuthMode = 'login' | 'register' | 'reset';

export function LoginPage() {
  return <AuthPage mode="login" />;
}

export function RegisterPage() {
  return <AuthPage mode="register" />;
}

export function ForgotPasswordPage() {
  return <AuthPage mode="reset" />;
}

function AuthPage({ mode }: { mode: AuthMode }) {
  const {
    signIn,
    register: createAccount,
    sendResetEmail,
    isDemoMode,
    authAvailable,
  } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState('');
  const heading = mode === 'login'
    ? 'Welcome back'
    : mode === 'register'
      ? 'Let’s grow your business'
      : 'Reset your password';

  const loginForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });
  const registerForm = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });
  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { email: '' },
  });

  async function submitLogin(values: SignInValues) {
    try {
      await signIn(values.email, values.password);
      navigate('/app', { replace: true });
    } catch (reason) {
      loginForm.setError('root', { message: authError(reason) });
    }
  }

  async function submitRegistration(values: RegistrationValues) {
    try {
      await createAccount(values.name, values.email, values.password);
      if (isDemoMode) {
        navigate('/onboarding', { replace: true });
      } else {
        registerForm.reset();
        setSuccess('Account created. Check your email and verify it before signing in.');
      }
    } catch (reason) {
      registerForm.setError('root', { message: authError(reason) });
    }
  }

  async function submitReset(values: ResetValues) {
    try {
      await sendResetEmail(values.email);
      setSuccess('If this email has an account, a password reset link is on its way.');
    } catch (reason) {
      resetForm.setError('root', { message: authError(reason) });
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-art">
        <div className="auth-art-glow" />
        <div className="auth-art-top">
          <Link className="landing-brand" to="/">
            <span className="brand-mark"><Sparkles size={16} /></span>
            <span>MarketMate <b>AI</b></span>
          </Link>
          <Link className="auth-back-link" to="/"><ArrowLeft size={15} /> Back to home</Link>
        </div>
        <div className="auth-art-copy">
          <span className="auth-art-kicker">A little more clarity, every day</span>
          <p>Thoughtful marketing,<br />made for your business.</p>
        </div>
        <div className="auth-art-orbit"><span /><span /><span /><Sparkles size={22} /></div>
        <span className="auth-art-caption">Your business has a story. Let’s help you tell it.</span>
      </div>
      <section className="auth-panel">
        <div className="auth-mobile-brand">
          <Link className="landing-brand" to="/">
            <span className="brand-mark"><Sparkles size={15} /></span>
            <span>MarketMate <b>AI</b></span>
          </Link>
        </div>
        <div className="auth-form-wrap">
          <p className="eyebrow">{mode === 'register' ? 'Create your workspace' : mode === 'reset' ? 'Account recovery' : 'Your workspace awaits'}</p>
          <h1>{heading}</h1>
          <p className="auth-intro">
            {mode === 'login'
              ? 'Sign in to pick up where you left off.'
              : mode === 'register'
                ? 'Create your account and take your first marketing step.'
                : 'We’ll email you a secure link to choose a new password.'}
          </p>

          {isDemoMode && (
            <div className="demo-notice">
              <span className="demo-pulse" />
              Demo mode is on. Your workspace is stored in this browser.
            </div>
          )}
          {!authAvailable && (
            <div className="form-error" role="alert">
              Account access is not configured yet. Please contact the site owner.
            </div>
          )}
          {success && <div className="success-message" role="status">{success}</div>}

          {mode === 'login' && (
            <form className="auth-form" onSubmit={loginForm.handleSubmit(submitLogin)} noValidate>
              <label className="field">
                <span>Email address</span>
                <input type="email" autoComplete="email" placeholder="you@yourbusiness.com" {...loginForm.register('email')} />
                <FieldError message={loginForm.formState.errors.email?.message} />
              </label>
              <label className="field">
                <span>Password</span>
                <div className="password-input">
                  <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" {...loginForm.register('password')} />
                  <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                <FieldError message={loginForm.formState.errors.password?.message} />
              </label>
              <div className="auth-help-row"><span /> <Link to="/forgot-password">Forgot password?</Link></div>
              <FormError message={loginForm.formState.errors.root?.message} />
              <button className="button button-dark auth-submit" type="submit" disabled={!authAvailable || loginForm.formState.isSubmitting}>
                {loginForm.formState.isSubmitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form className="auth-form" onSubmit={registerForm.handleSubmit(submitRegistration)} noValidate>
              <label className="field">
                <span>Your name</span>
                <input autoComplete="name" placeholder="How should we call you?" {...registerForm.register('name')} />
                <FieldError message={registerForm.formState.errors.name?.message} />
              </label>
              <label className="field">
                <span>Email address</span>
                <input type="email" autoComplete="email" placeholder="you@yourbusiness.com" {...registerForm.register('email')} />
                <FieldError message={registerForm.formState.errors.email?.message} />
              </label>
              <div className="form-two-col">
                <label className="field">
                  <span>Password</span>
                  <input type="password" autoComplete="new-password" placeholder="At least 8 characters" {...registerForm.register('password')} />
                  <FieldError message={registerForm.formState.errors.password?.message} />
                </label>
                <label className="field">
                  <span>Confirm password</span>
                  <input type="password" autoComplete="new-password" placeholder="Type it again" {...registerForm.register('confirmPassword')} />
                  <FieldError message={registerForm.formState.errors.confirmPassword?.message} />
                </label>
              </div>
              <FormError message={registerForm.formState.errors.root?.message} />
              <button className="button button-dark auth-submit" type="submit" disabled={!authAvailable || registerForm.formState.isSubmitting}>
                {registerForm.formState.isSubmitting ? 'Creating account…' : 'Create my account'} <ArrowRight size={16} />
              </button>
              <p className="terms-note">AI-generated suggestions can be inaccurate. Review them before publishing.</p>
            </form>
          )}

          {mode === 'reset' && (
            <form className="auth-form" onSubmit={resetForm.handleSubmit(submitReset)} noValidate>
              <label className="field">
                <span>Email address</span>
                <input type="email" autoComplete="email" placeholder="you@yourbusiness.com" {...resetForm.register('email')} />
                <FieldError message={resetForm.formState.errors.email?.message} />
              </label>
              <FormError message={resetForm.formState.errors.root?.message} />
              <button className="button button-dark auth-submit" type="submit" disabled={!authAvailable || resetForm.formState.isSubmitting}>
                {resetForm.formState.isSubmitting ? 'Sending link…' : 'Send reset link'} <ArrowRight size={16} />
              </button>
              <Link to="/login" className="auth-back-link centered"><ArrowLeft size={15} /> Back to sign in</Link>
            </form>
          )}

          {mode !== 'reset' && (
            <p className="auth-switch">
              {mode === 'login' ? 'New to MarketMate?' : 'Already have an account?'}
              {' '}
              <Link to={mode === 'login' ? '/register' : '/login'}>
                {mode === 'login' ? 'Create an account' : 'Sign in'}
              </Link>
            </p>
          )}
        </div>
        <p className="auth-footer">Professional marketing intelligence, made simple.</p>
      </section>
    </main>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <small className="field-error">{message}</small> : null;
}

function FormError({ message }: { message?: string }) {
  return message ? <div className="form-error" role="alert">{message}</div> : null;
}

function authError(reason: unknown): string {
  if (!(reason instanceof Error)) return 'We could not complete that request. Please try again.';
  if (reason.message.includes('auth/invalid-credential')) return 'Email or password is incorrect.';
  if (reason.message.includes('auth/email-already-in-use')) return 'An account already uses this email.';
  if (reason.message.includes('auth/weak-password')) return 'Choose a stronger password with at least 8 characters.';
  if (reason.message.includes('auth/network-request-failed')) return 'Connection problem. Check your internet and try again.';
  return reason.message;
}

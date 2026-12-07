import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { AppShell } from './components/AppShell';
import { LoadingState } from './components/PageParts';
import { ToastProvider } from './components/ToastProvider';

const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const LoginPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.ForgotPasswordPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const ContentStudioPage = lazy(() => import('./pages/ContentStudioPage').then((module) => ({ default: module.ContentStudioPage })));
const AutopilotPage = lazy(() => import('./pages/AutopilotPage').then((module) => ({ default: module.AutopilotPage })));
const CampaignsPage = lazy(() => import('./pages/CampaignsPage').then((module) => ({ default: module.CampaignsPage })));
const CampaignDetailPage = lazy(() => import('./pages/CampaignsPage').then((module) => ({ default: module.CampaignDetailPage })));
const AudiencePage = lazy(() => import('./pages/ResearchPages').then((module) => ({ default: module.AudiencePage })));
const OffersPage = lazy(() => import('./pages/ResearchPages').then((module) => ({ default: module.OffersPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })));
const CampaignDoctorPage = lazy(() => import('./pages/CampaignDoctorPage').then((module) => ({ default: module.CampaignDoctorPage })));
const LibraryPage = lazy(() => import('./pages/LibrarySettingsPage').then((module) => ({ default: module.LibraryPage })));
const SettingsPage = lazy(() => import('./pages/LibrarySettingsPage').then((module) => ({ default: module.SettingsPage })));

function ProtectedApp() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell />;
}

function ProtectedScreen({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <span className="brand-mark">404</span>
      <p className="eyebrow">Looks like this page took a detour</p>
      <h1>We can’t find that page.</h1>
      <Link to="/" className="button button-dark">Go back home</Link>
    </main>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/onboarding" element={<ProtectedScreen><OnboardingPage /></ProtectedScreen>} />
        <Route path="/app" element={<ProtectedApp />}>
          <Route index element={<DashboardPage />} />
          <Route path="content" element={<ContentStudioPage />} />
          <Route path="autopilot" element={<AutopilotPage />} />
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route path="audience" element={<AudiencePage />} />
          <Route path="offers" element={<OffersPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="doctor" element={<CampaignDoctorPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppErrorBoundary>
            <AppRoutes />
          </AppErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

import { useState } from 'react';
import {
  BarChart3,
  Bot,
  BriefcaseBusiness,
  ChevronDown,
  CircleHelp,
  FileText,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  Settings,
  Sparkles,
  Stethoscope,
  UsersRound,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

const navigation = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/content', label: 'Content studio', icon: Sparkles },
  { to: '/app/autopilot', label: 'Marketing autopilot', icon: Bot },
  { to: '/app/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/app/audience', label: 'Customer intelligence', icon: UsersRound },
  { to: '/app/offers', label: 'Offer generator', icon: Gift },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/doctor', label: 'Campaign doctor', icon: Stethoscope },
  { to: '/app/library', label: 'Content library', icon: FileText },
];

export function AppShell() {
  const { user, signOut, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  const navContent = (
    <>
      <Link to="/app" className="app-brand" onClick={() => setMobileOpen(false)}>
        <span className="brand-mark"><Sparkles size={16} /></span>
        <span>MarketMate<span className="brand-ai"> AI</span></span>
      </Link>
      <div className="workspace-switcher">
        <span className="workspace-icon"><BriefcaseBusiness size={16} /></span>
        <span className="workspace-name">{user?.displayName || 'Your workspace'}</span>
        <ChevronDown size={14} />
      </div>
      <p className="sidebar-label">WORKSPACE</p>
      <nav className="sidebar-nav" aria-label="Workspace">
        {navigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <NavLink to="/app/settings" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`} onClick={() => setMobileOpen(false)}>
        <Settings size={17} strokeWidth={1.8} />
        <span>Settings</span>
      </NavLink>
      <Link to="/" className="sidebar-link"><CircleHelp size={17} /><span>Help center</span></Link>
      {isDemoMode && (
        <div className="demo-sidebar-note">
          <span className="demo-pulse" />
          Demo mode · saved in this browser
        </div>
      )}
      <div className="sidebar-user">
        <div className="avatar">{(user?.displayName || 'M').slice(0, 1).toUpperCase()}</div>
        <div className="sidebar-user-details">
          <strong>{user?.displayName || 'Workspace owner'}</strong>
          <span>{user?.email}</span>
        </div>
        <button type="button" className="icon-button" aria-label="Sign out" onClick={() => void handleSignOut()}>
          <LogOut size={16} />
        </button>
      </div>
    </>
  );

  return (
    <div className="app-frame">
      <aside className="sidebar desktop-sidebar">{navContent}</aside>
      <div className="mobile-topbar">
        <Link to="/app" className="app-brand">
          <span className="brand-mark"><Sparkles size={16} /></span>
          <span>MarketMate<span className="brand-ai"> AI</span></span>
        </Link>
        <button
          type="button"
          className="icon-button mobile-menu-button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {mobileOpen && (
        <div className="mobile-sidebar-backdrop" onClick={() => setMobileOpen(false)}>
          <aside className="sidebar mobile-sidebar" onClick={(event) => event.stopPropagation()}>
            {navContent}
          </aside>
        </div>
      )}
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}

import { useAuth } from '../auth/AuthContext.jsx';
import Logo from './Logo.jsx';
import IdeasDashboard from '../ideas/IdeasDashboard.jsx';

// Initials fallback when a user has no picture.
function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export default function AppShell() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar__brand">
          <Logo size={28} />
          <span className="topbar__wordmark">BrainBud</span>
        </div>

        <div className="topbar__user">
          {user?.picture ? (
            <img
              className="avatar"
              src={user.picture}
              alt=""
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="avatar avatar--initials">{initials(user?.name)}</span>
          )}
          <span className="topbar__name">{user?.name}</span>
          <button type="button" className="btn btn--ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <main className="shell__body">
        <IdeasDashboard />
      </main>
    </div>
  );
}
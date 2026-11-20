import Logo from './Logo.jsx';

// Shown while the bootstrap /auth/me is in flight. Deliberately quiet — its
// only job is to avoid a flash of the login screen before the check resolves.
export default function LoadingScreen() {
  return (
    <div className="screen screen--center">
      <div className="loading">
        <Logo size={48} glow />
        <p className="loading__label">Checking your session</p>
      </div>
    </div>
  );
}

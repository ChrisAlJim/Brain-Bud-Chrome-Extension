import { useAuth } from '../auth/AuthContext.jsx';

// Shown when the bootstrap check fails for a reason that ISN'T a 401 — almost
// always the backend not running. States the problem and the fix; no apology.
export default function ErrorScreen() {
  const { error, retry } = useAuth();

  return (
    <div className="screen screen--center">
      <main className="errpane">
        <p className="errpane__eyebrow">Can&rsquo;t reach BrainBud</p>
        <h1 className="errpane__title">The backend isn&rsquo;t responding.</h1>
        <p className="errpane__sub">
          Start the server at <code>localhost:3000</code>, confirm this app is on
          an origin in its <code>ALLOWED_ORIGINS</code>, then try again.
        </p>
        {error?.message ? (
          <p className="errpane__detail">{error.message}</p>
        ) : null}
        <button type="button" className="btn btn--primary" onClick={retry}>
          Try again
        </button>
      </main>
    </div>
  );
}

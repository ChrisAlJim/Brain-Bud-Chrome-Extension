import { useAuth } from '../auth/AuthContext.jsx';
import LoopMark from './LoopMark.jsx';

// Person icon — mirrors YouTube's sign-in affordance.
function PersonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.5-8 5.5V21h16v-1.5c0-3-3.6-5.5-8-5.5z" />
    </svg>
  );
}

export default function LoginScreen() {
  const { login } = useAuth();

  return (
    <div className="screen screen--center">
      <main className="login">
        <LoopMark size={64} animate />

        <p className="login__eyebrow">BrainBud</p>
        <h1 className="login__title">Close the loop on every idea.</h1>
        <p className="login__sub">
          Sign in to review the ideas you&rsquo;ve captured, edit them, and link
          the videos you actually made.
        </p>

        <button type="button" className="btn btn--signin" onClick={login}>
          <PersonIcon />
          <span>Sign in</span>
        </button>

        <p className="login__foot">
          You&rsquo;ll sign in with your Google account &middot;{' '}
          <code>localhost:3000</code>
        </p>
      </main>
    </div>
  );
}
import { useState } from 'react';
import LoopMark from '../components/LoopMark.jsx';
import Logo from '../components/Logo.jsx';

// The public landing page — the web app's front door now that capture lives in
// the extension. Minimal on purpose: the brand mark, the one-line pitch, and a
// single call to install the extension. No auth, no dashboard.
//
// Distribution is still manual (unpacked), so the primary action reveals the
// load-unpacked steps rather than linking to a store listing.
export default function LandingPage() {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div className="landing">
      <header className="landing__brand">
        <Logo size={22} />
        <span>BrainBud</span>
      </header>

      <main className="landing__hero">
        <LoopMark size={72} animate />

        <h1 className="landing__title">Find your spark. Create something.</h1>
        <p className="landing__sub">
          Every video you watch is full of ideas waiting to become real. Save
          the ones that inspire you the moment they strike — and let them grow
          into the things you make. All from the BrainBud browser extension.
        </p>

        <button
          type="button"
          className="btn btn--primary landing__cta"
          onClick={() => setShowSteps((v) => !v)}
          aria-expanded={showSteps}
        >
          {showSteps ? 'Hide install steps' : 'Install the extension'}
        </button>

        {showSteps && (
          <ol className="landing__steps">
            <li>
              Open <code>chrome://extensions</code> in Chrome.
            </li>
            <li>
              Turn on <b>Developer mode</b> (top-right toggle).
            </li>
            <li>
              Click <b>Load unpacked</b> and select the BrainBud{' '}
              <code>extension</code> folder.
            </li>
            <li>
              Pin BrainBud, open a YouTube video, and click the icon to capture
              your first idea.
            </li>
          </ol>
        )}
      </main>

      <footer className="landing__foot">
        <span>BrainBud — turn everyday inspiration into what you make.</span>
      </footer>
    </div>
  );
}

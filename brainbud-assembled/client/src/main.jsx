import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import LandingPage from './landing/LandingPage.jsx';
import SharePage from './share/SharePage.jsx';
import './styles.css';
import './landing/landing.css';
import './share/share.css';

// The web app is now just two public, no-auth surfaces:
//   /i/<token> -> the shared idea (SharePage)
//   anything else -> the landing page that points people to the extension
// Capture and idea management live in the extension, so there's no auth gate
// or dashboard here anymore. (The old auth/ and ideas/ code is left on disk,
// unrendered, in case it's needed again.)
const shareMatch = window.location.pathname.match(/^\/i\/([^/]+)\/?$/);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {shareMatch ? (
      <SharePage token={decodeURIComponent(shareMatch[1])} />
    ) : (
      <LandingPage />
    )}
  </StrictMode>
);

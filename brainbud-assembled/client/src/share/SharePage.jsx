import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api.js';
import { formatTimestamp, thumbnailFor, youtubeWatchUrl } from '../ideas/format.js';
import LoopMark from '../components/LoopMark.jsx';
import Logo from '../components/Logo.jsx';

// The public share page. Rendered OUTSIDE the auth provider (see main.jsx), so
// anyone with the link sees it whether or not they're logged in. It reads the
// redacted public endpoint by share token and shows the idea, the video that
// sparked it, and — if the loop is closed — what they made.
export default function SharePage({ token }) {
  const [state, setState] = useState('loading'); // loading | ready | notfound | error
  const [idea, setIdea] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await api(`/public/ideas/${encodeURIComponent(token)}`);
        if (!alive) return;
        setIdea(data);
        setState('ready');
      } catch (err) {
        if (!alive) return;
        setState(err instanceof ApiError && err.status === 404 ? 'notfound' : 'error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  if (state === 'loading') {
    return (
      <div className="share">
        <ShareBrand />
        <div className="share__center">
          <Logo size={48} glow />
        </div>
      </div>
    );
  }

  if (state === 'notfound' || state === 'error') {
    const notFound = state === 'notfound';
    return (
      <div className="share">
        <ShareBrand />
        <div className="share__center share__msg">
          <h1 className="share__msg-title">
            {notFound ? 'This idea isn’t shared' : 'Something went wrong'}
          </h1>
          <p className="share__msg-sub">
            {notFound
              ? 'The link may have been turned off, or it never existed.'
              : 'We couldn’t load this idea. Try again in a moment.'}
          </p>
          <a className="btn btn--primary" href="/">Go to BrainBud</a>
        </div>
      </div>
    );
  }

  const made = idea.status === 'made';
  const ts = formatTimestamp(idea.sourceTimestampSeconds);

  return (
    <div className="share">
      <ShareBrand />
      <main className="share__card">
        <p className="share__eyebrow">A BrainBud idea</p>
        <h1 className="share__title">{idea.name}</h1>
        <p className="share__desc">{idea.description}</p>

        <section className="share__videos">
          <VideoBlock
            label="Sparked by"
            video={idea.sourceVideo}
            href={youtubeWatchUrl(idea.sourceVideo.youtubeId, idea.sourceTimestampSeconds)}
            badge={ts}
          />
          {made ? (
            <>
              <div className="share__loop" aria-hidden="true">
                <LoopMark size={28} closed />
              </div>
              <VideoBlock
                label="What they made"
                video={idea.madeVideo}
                href={youtubeWatchUrl(idea.madeVideo.youtubeId)}
                accent
              />
            </>
          ) : (
            <p className="share__open">An open idea — not made yet.</p>
          )}
        </section>
      </main>

      <footer className="share__foot">
        <a href="/">BrainBud</a> — turn what you watch into what you make.
      </footer>
    </div>
  );
}

function ShareBrand() {
  return (
    <header className="share__brand">
      <a href="/" className="share__brand-link">
        <Logo size={22} />
        <span>BrainBud</span>
      </a>
    </header>
  );
}

function VideoBlock({ label, video, href, badge, accent }) {
  const thumb = thumbnailFor(video);
  return (
    <a
      className={`vblock ${accent ? 'vblock--accent' : ''}`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="vblock__label">{label}</span>
      <span className="vblock__thumb">
        {thumb ? <img src={thumb} alt="" /> : <span className="vblock__thumb-blank" />}
        {badge ? <span className="vblock__badge">{badge}</span> : null}
        <span className="vblock__play" aria-hidden="true">▶</span>
      </span>
      <span className="vblock__title">{video.title || 'Watch on YouTube'}</span>
      {video.channelName ? <span className="vblock__ch">{video.channelName}</span> : null}
    </a>
  );
}

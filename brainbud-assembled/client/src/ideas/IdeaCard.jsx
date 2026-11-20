import { useState } from 'react';
import LoopMark from '../components/LoopMark.jsx';
import { formatTimestamp, thumbnailFor, youtubeWatchUrl } from './format.js';

// One idea. The source video's thumbnail is the hero (clickable, jumps to the
// captured timestamp on YouTube). The loop mark encodes status: a gap = open,
// a closed ring = made. A made idea also shows the video that closed it.
export default function IdeaCard({ idea, onEdit, onLink, onUnlink, onDelete, onShare, onUnshare }) {
  const made = idea.status === 'made';
  const shared = Boolean(idea.shareToken);
  const [copy, setCopy] = useState('idle'); // idle | copied | error
  const sourceThumb = thumbnailFor(idea.sourceVideo);
  const sourceUrl = youtubeWatchUrl(idea.sourceVideo.youtubeId, idea.sourceTimestampSeconds);
  const ts = formatTimestamp(idea.sourceTimestampSeconds);

  async function copyLink() {
    try {
      let token = idea.shareToken;
      if (!token) token = (await onShare(idea.id)).shareToken; // mint on first share
      await navigator.clipboard.writeText(`${window.location.origin}/i/${token}`);
      setCopy('copied');
    } catch {
      setCopy('error');
    }
    setTimeout(() => setCopy('idle'), 1800);
  }

  const copyLabel = copy === 'copied' ? 'Link copied' : copy === 'error' ? 'Copy failed' : shared ? 'Copy link' : 'Share';

  return (
    <article className="card">
      <a
        className="card__thumb"
        href={sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Watch the source video on YouTube${ts ? ` at ${ts}` : ''}`}
      >
        {sourceThumb ? <img src={sourceThumb} alt="" loading="lazy" /> : <span className="card__thumb-blank" />}
        {ts ? <span className="card__ts">{ts}</span> : null}
      </a>

      <div className="card__body">
        <span className={`status status--${made ? 'made' : 'open'}`}>
          <LoopMark size={15} closed={made} />
          {made ? 'Made' : 'Open'}
        </span>

        <h3 className="card__title">{idea.name}</h3>
        <p className="card__desc">{idea.description}</p>

        <p className="card__from">
          From <span className="card__from-title">{idea.sourceVideo.title || 'a YouTube video'}</span>
          {idea.sourceVideo.channelName ? (
            <span className="card__from-ch"> · {idea.sourceVideo.channelName}</span>
          ) : null}
        </p>

        {made ? (
          <a
            className="made-row"
            href={youtubeWatchUrl(idea.madeVideo.youtubeId)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {thumbnailFor(idea.madeVideo) ? (
              <img className="made-row__thumb" src={thumbnailFor(idea.madeVideo)} alt="" loading="lazy" />
            ) : null}
            <span className="made-row__text">
              <span className="made-row__label">You made</span>
              <span className="made-row__title">{idea.madeVideo.title || 'your video'}</span>
            </span>
          </a>
        ) : null}
      </div>

      <div className="card__actions">
        {made ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onUnlink(idea)}>
            Reopen
          </button>
        ) : (
          <button type="button" className="btn btn--made btn--sm" onClick={() => onLink(idea)}>
            Link the video
          </button>
        )}
        <span className="card__actions-spacer" />
        <button type="button" className="btn btn--ghost btn--sm" onClick={copyLink}>
          {copyLabel}
        </button>
        {shared ? (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onUnshare(idea.id)}
            title="Turn off the share link"
          >
            Unshare
          </button>
        ) : null}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(idea)}>
          Edit
        </button>
        <button type="button" className="btn btn--quiet-danger btn--sm" onClick={() => onDelete(idea)}>
          Delete
        </button>
      </div>
    </article>
  );
}

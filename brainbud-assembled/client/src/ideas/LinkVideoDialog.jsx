import { useState } from 'react';
import Modal from './Modal.jsx';
import { ApiError } from '../lib/api.js';
import { parseYouTubeId, thumbnailFor } from './format.js';

// Close the loop: link the video the user actually made. They paste the YouTube
// link (or bare id) of their upload; we derive the id and a thumbnail. Title is
// optional — without the YouTube Data API we can't fetch it, so we let them
// type a label if they want one. (In the extension flow this id will come from
// the detected upload instead of a paste — same endpoint underneath.)
export default function LinkVideoDialog({ idea, onLink, onClose }) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const youtubeId = parseYouTubeId(url);
  const preview = youtubeId ? thumbnailFor({ youtubeId }) : null;

  const submit = async () => {
    setError(null);
    if (!youtubeId) {
      return setError("That doesn't look like a YouTube link. Paste the URL of your upload.");
    }
    setSaving(true);
    try {
      await onLink({
        youtubeId,
        title: title.trim() || null,
        thumbnailUrl: thumbnailFor({ youtubeId }),
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not link the video.');
      setSaving(false);
    }
  };

  return (
    <Modal title="Link the video you made" onClose={onClose}>
      <p className="modal__lead">
        Paste the link to the video you made from &ldquo;{idea.name}.&rdquo; This closes the loop and
        marks the idea as made.
      </p>

      <div className="field">
        <label className="field__label" htmlFor="link-url">YouTube link</label>
        <input
          id="link-url"
          className="field__input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=…"
          autoFocus
        />
      </div>

      {preview ? (
        <div className="link-preview">
          <img src={preview} alt="" className="link-preview__thumb" />
          <span className="link-preview__ok">
            Found video <code>{youtubeId}</code>
          </span>
        </div>
      ) : null}

      <div className="field">
        <label className="field__label" htmlFor="link-title">
          Title <span className="field__hint">— optional</span>
        </label>
        <input
          id="link-title"
          className="field__input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What you called your video"
        />
      </div>

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn--made"
          onClick={submit}
          disabled={saving || !youtubeId}
        >
          {saving ? 'Linking…' : 'Close the loop'}
        </button>
      </div>
    </Modal>
  );
}

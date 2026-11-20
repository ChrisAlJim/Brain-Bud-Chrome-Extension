import { useState } from 'react';
import Modal from './Modal.jsx';
import { ApiError } from '../lib/api.js';
import { formatTimestamp } from './format.js';

// Edit name / description / source timestamp. Sends only changed fields (the
// backend PATCH accepts any subset). A blank timestamp clears it (PATCH accepts
// null). Closes with no request if nothing actually changed.
export default function EditIdeaDialog({ idea, onSave, onClose }) {
  const [name, setName] = useState(idea.name);
  const [description, setDescription] = useState(idea.description);
  const [timestamp, setTimestamp] = useState(
    idea.sourceTimestampSeconds == null ? '' : String(idea.sourceTimestampSeconds)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const tsRaw = timestamp.trim();
  const tsNum = Number(tsRaw);
  const tsValid = tsRaw === '' || (Number.isInteger(tsNum) && tsNum >= 0);

  const submit = async () => {
    setError(null);
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    if (!trimmedName) return setError('Give the idea a name.');
    if (!trimmedDesc) return setError('Add a short description.');
    if (!tsValid) return setError('Timestamp must be a whole number of seconds, or blank.');

    const patch = {};
    if (trimmedName !== idea.name) patch.name = trimmedName;
    if (trimmedDesc !== idea.description) patch.description = trimmedDesc;
    const ts = tsRaw === '' ? null : tsNum;
    if (ts !== (idea.sourceTimestampSeconds ?? null)) patch.sourceTimestampSeconds = ts;

    if (Object.keys(patch).length === 0) return onClose();

    setSaving(true);
    try {
      await onSave(patch);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save changes.');
      setSaving(false);
    }
  };

  return (
    <Modal title="Edit idea" onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="edit-name">Name</label>
        <input
          id="edit-name"
          className="field__input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
          autoFocus
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="edit-desc">Description</label>
        <textarea
          id="edit-desc"
          className="field__input field__input--area"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="edit-ts">
          Timestamp <span className="field__hint">— seconds into the video, optional</span>
        </label>
        <input
          id="edit-ts"
          className="field__input field__input--short"
          inputMode="numeric"
          value={timestamp}
          onChange={(e) => setTimestamp(e.target.value)}
          placeholder="e.g. 312"
        />
        {tsRaw !== '' && tsValid ? (
          <span className="field__hint">= {formatTimestamp(tsNum)}</span>
        ) : null}
      </div>

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button type="button" className="btn btn--primary" onClick={submit} disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </Modal>
  );
}

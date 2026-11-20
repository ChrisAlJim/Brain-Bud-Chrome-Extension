import { useCallback, useEffect, useState } from 'react';
import * as ideasApi from './ideasApi.js';

// Owns the dashboard's data: loads all ideas once, then keeps local state in
// sync as the user edits, links, unlinks, and deletes. Each mutation calls the
// backend and reconciles the RETURNED idea into state — the backend is the
// source of truth for derived fields like `status`, so we never compute them
// here. A 401 is handled globally by the auth layer, so it isn't special-cased.
export function useIdeas() {
  const [ideas, setIdeas] = useState([]);
  const [state, setState] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      setIdeas(await ideasApi.listIdeas());
      setState('ready');
    } catch (err) {
      setError(err);
      setState('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (updated) =>
    setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));

  // Mutations throw on failure so the calling dialog can show an inline error
  // and keep itself open; on success they resolve and the dialog closes.
  const edit = useCallback(async (id, patch) => {
    replace(await ideasApi.updateIdea(id, patch));
  }, []);

  const link = useCallback(async (id, madeVideo) => {
    replace(await ideasApi.linkMadeVideo(id, madeVideo));
  }, []);

  const unlink = useCallback(async (id) => {
    replace(await ideasApi.unlinkMadeVideo(id));
  }, []);

  const remove = useCallback(async (id) => {
    await ideasApi.deleteIdea(id);
    setIdeas((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const share = useCallback(async (id) => {
    const updated = await ideasApi.shareIdea(id);
    replace(updated);
    return updated; // caller needs the new shareToken to build the link
  }, []);

  const unshare = useCallback(async (id) => {
    replace(await ideasApi.unshareIdea(id));
  }, []);

  return { ideas, state, error, reload: load, edit, link, unlink, remove, share, unshare };
}

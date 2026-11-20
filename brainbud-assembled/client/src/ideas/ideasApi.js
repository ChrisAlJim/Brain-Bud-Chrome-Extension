// Idea endpoints, wrapped over the shared api() client (which already forces
// credentials and normalizes errors). Thin on purpose — no logic here, just the
// HTTP shapes from BACKEND_REFERENCE.
import { api } from '../lib/api.js';

export const listIdeas = () => api('/ideas');

export const updateIdea = (id, patch) =>
  api(`/ideas/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });

export const linkMadeVideo = (id, madeVideo) =>
  api(`/ideas/${id}/link`, { method: 'POST', body: JSON.stringify({ madeVideo }) });

export const unlinkMadeVideo = (id) =>
  api(`/ideas/${id}/link`, { method: 'DELETE' });

export const deleteIdea = (id) =>
  api(`/ideas/${id}`, { method: 'DELETE' });

export const shareIdea = (id) =>
  api(`/ideas/${id}/share`, { method: 'POST' });

export const unshareIdea = (id) =>
  api(`/ideas/${id}/share`, { method: 'DELETE' });

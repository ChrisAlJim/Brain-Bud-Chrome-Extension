import { useMemo, useState } from 'react';
import { useIdeas } from './useIdeas.js';
import IdeaCard from './IdeaCard.jsx';
import EmptyState from './EmptyState.jsx';
import EditIdeaDialog from './EditIdeaDialog.jsx';
import LinkVideoDialog from './LinkVideoDialog.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'made', label: 'Made' },
];

export default function IdeasDashboard() {
  const { ideas, state, error, reload, edit, link, unlink, remove, share, unshare } = useIdeas();
  const [filter, setFilter] = useState('all');
  const [dialog, setDialog] = useState(null); // { type: 'edit'|'link'|'reopen'|'delete', idea }

  const counts = useMemo(
    () => ({
      all: ideas.length,
      open: ideas.filter((i) => i.status === 'open').length,
      made: ideas.filter((i) => i.status === 'made').length,
    }),
    [ideas]
  );

  const visible = useMemo(
    () => (filter === 'all' ? ideas : ideas.filter((i) => i.status === filter)),
    [ideas, filter]
  );

  const close = () => setDialog(null);

  return (
    <div className="dashboard">
      <header className="dash-head">
        <div>
          <h1 className="dash-head__title">Your ideas</h1>
          <p className="dash-head__sub">
            {state === 'ready' && ideas.length > 0
              ? `${counts.open} open · ${counts.made} made`
              : 'Everything you’ve captured from the videos you watch'}
          </p>
        </div>

        {state === 'ready' && ideas.length > 0 ? (
          <div className="seg" role="tablist" aria-label="Filter ideas">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`seg__btn ${filter === f.key ? 'is-active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label} <span className="seg__count">{counts[f.key]}</span>
              </button>
            ))}
          </div>
        ) : null}
      </header>

      {state === 'loading' ? (
        <div className="idea-grid" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card card--skeleton" />
          ))}
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="empty">
          <h2 className="empty__title">Couldn’t load your ideas</h2>
          <p className="empty__sub">
            {error?.message || 'Something went wrong reaching the backend.'}
          </p>
          <button type="button" className="btn btn--primary" onClick={reload}>
            Try again
          </button>
        </div>
      ) : null}

      {state === 'ready' && ideas.length === 0 ? <EmptyState variant="none" /> : null}

      {state === 'ready' && ideas.length > 0 && visible.length === 0 ? (
        <EmptyState variant={filter} />
      ) : null}

      {state === 'ready' && visible.length > 0 ? (
        <div className="idea-grid">
          {visible.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              onEdit={(i) => setDialog({ type: 'edit', idea: i })}
              onLink={(i) => setDialog({ type: 'link', idea: i })}
              onUnlink={(i) => setDialog({ type: 'reopen', idea: i })}
              onDelete={(i) => setDialog({ type: 'delete', idea: i })}
              onShare={share}
              onUnshare={unshare}
            />
          ))}
        </div>
      ) : null}

      {dialog?.type === 'edit' ? (
        <EditIdeaDialog
          idea={dialog.idea}
          onSave={(patch) => edit(dialog.idea.id, patch)}
          onClose={close}
        />
      ) : null}

      {dialog?.type === 'link' ? (
        <LinkVideoDialog
          idea={dialog.idea}
          onLink={(madeVideo) => link(dialog.idea.id, madeVideo)}
          onClose={close}
        />
      ) : null}

      {dialog?.type === 'reopen' ? (
        <ConfirmDialog
          title="Reopen this idea?"
          body={`This unlinks “${dialog.idea.madeVideo?.title || 'your video'}” and marks “${dialog.idea.name}” as open again. You can re-link a video anytime.`}
          confirmLabel="Reopen"
          onConfirm={() => unlink(dialog.idea.id)}
          onClose={close}
        />
      ) : null}

      {dialog?.type === 'delete' ? (
        <ConfirmDialog
          title="Delete this idea?"
          body={`“${dialog.idea.name}” will be permanently removed. This can’t be undone.`}
          confirmLabel="Delete idea"
          danger
          onConfirm={() => remove(dialog.idea.id)}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

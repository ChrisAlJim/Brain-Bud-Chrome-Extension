import { useEffect, useRef } from 'react';

// Lightweight modal: dimmed overlay + centered panel. Closes on Escape and on
// overlay click, moves focus into the panel on open, and restores it on close.
// Not a full focus-trap, but it covers the common keyboard path; only one modal
// is ever open at a time in this app.
export default function Modal({ title, onClose, children }) {
  const panelRef = useRef(null);
  const lastFocused = useRef(null);

  useEffect(() => {
    lastFocused.current = document.activeElement;
    panelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      lastFocused.current?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="modal__head">
          <h2 className="modal__title" id="modal-title">{title}</h2>
          <button type="button" className="modal__close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

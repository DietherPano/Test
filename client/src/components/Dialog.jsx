import { useEffect, useId, useRef } from 'react';

/** A modal window. It is open for as long as it is rendered. */
export function Dialog({ title, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  function handleClose() {
    // The browser focuses the button that opened this. Drop that, so Enter works in the hall.
    document.activeElement?.blur();
    onClose();
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} onClose={handleClose}>
      <h2 id={titleId}>{title}</h2>
      {children}
      <button
        type="button"
        className="close"
        aria-label="Close"
        onClick={() => dialogRef.current.close()}
      >
        ×
      </button>
    </dialog>
  );
}

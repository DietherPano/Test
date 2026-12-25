import { useEffect, useId, useRef } from 'react';

/**
 * A modal window. It is open for as long as it is rendered. It asks before closing if someone
 * typed something, or if `hasUnsaved` is true.
 */
export function Dialog({ title, hasUnsaved = false, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  function mayClose() {
    const texts = [...dialogRef.current.querySelectorAll('textarea')];
    const isChanged = hasUnsaved || texts.some((text) => text.value !== text.defaultValue);
    return !isChanged || confirm('Close this window and lose what you added?');
  }

  function handleCancel(event) {
    // File choosers inside the window send this event too.
    if (event.target === dialogRef.current && !mayClose()) event.preventDefault();
  }

  function handleClose() {
    // The browser focuses the button that opened this. Drop that, so Enter works in the hall.
    document.activeElement?.blur();
    onClose();
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} onCancel={handleCancel} onClose={handleClose}>
      <h2 id={titleId}>{title}</h2>
      {children}
      <button
        type="button"
        className="close"
        aria-label="Close"
        onClick={() => {
          if (mayClose()) dialogRef.current.close();
        }}
      >
        ×
      </button>
    </dialog>
  );
}

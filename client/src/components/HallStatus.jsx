/** Fills the page until the hall has loaded. `problem` is why it could not, or null. */
export function HallStatus({ problem }) {
  return (
    <div className="hall-status" role="status">
      {problem ? (
        <p>
          The hall could not be opened. Trying again…
          <span className="meta">{problem}</span>
        </p>
      ) : (
        <p>Opening the hall…</p>
      )}
    </div>
  );
}

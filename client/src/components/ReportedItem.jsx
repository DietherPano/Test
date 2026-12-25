import { REPORT_REASONS } from '../../../shared/report-reasons.js';
import { confirmBan, projectName } from '../projects.js';

/**
 * One reported project or comment, with the decisions an admin can make. `kind` is the word for
 * it, `author` who added it, and `text` what they wrote. `children` go below that.
 */
export function ReportedItem({
  item,
  kind,
  author,
  text,
  isBusy,
  onKeep,
  onRemove,
  onBan,
  children,
}) {
  function remove() {
    if (confirm(`Remove this ${kind} by ${author}?`)) onRemove();
  }
  function ban() {
    if (confirmBan(author)) onBan();
  }

  return (
    <li>
      <a href={item.url} target="_blank" rel="noreferrer">
        {projectName(item)}
      </a>
      <p className="meta">
        {kind === 'comment' ? 'Comment' : 'Added'} by {author}
      </p>
      {text && <blockquote>{text}</blockquote>}
      {children}
      <ul className="report-reasons">
        {item.reports.map((report) => (
          <li key={report.reportedBy}>
            <strong>{REPORT_REASONS[report.reason]}</strong>
            {report.details && `: ${report.details}`}
            <span className="meta"> ({report.reportedBy})</span>
          </li>
        ))}
      </ul>
      <div className="actions">
        <button type="button" disabled={isBusy} onClick={onKeep}>
          Keep {kind}
        </button>
        <button type="button" disabled={isBusy} onClick={remove}>
          Remove {kind}
        </button>
        <button type="button" className="danger" disabled={isBusy} onClick={ban}>
          Ban {author}
        </button>
      </div>
    </li>
  );
}

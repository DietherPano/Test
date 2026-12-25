import { REPORT_REASONS } from '../../../shared/report-reasons.js';
import { useModeration } from '../hooks/useModeration.js';
import { confirmBan, projectName } from '../projects.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';

function ReportedProject({ project, isBusy, onDismiss, onRemove, onBan }) {
  const { addedBy, addedById, note, reports, url } = project;

  function remove() {
    if (confirm(`Remove ${projectName(project)} from the hall?`)) onRemove(project.id);
  }
  function ban() {
    if (confirmBan(addedBy)) onBan(addedById);
  }

  return (
    <li>
      <a href={url} target="_blank" rel="noreferrer">
        {projectName(project)}
      </a>
      <p className="meta">Added by {addedBy}</p>
      {note && <blockquote>{note}</blockquote>}
      <ul className="report-reasons">
        {reports.map((report) => (
          <li key={report.reportedBy}>
            <strong>{REPORT_REASONS[report.reason]}</strong>
            {report.details && `: ${report.details}`}
            <span className="meta"> ({report.reportedBy})</span>
          </li>
        ))}
      </ul>
      <div className="actions">
        <button type="button" disabled={isBusy} onClick={() => onDismiss(project.id)}>
          Keep project
        </button>
        <button type="button" disabled={isBusy} onClick={remove}>
          Remove project
        </button>
        <button type="button" className="danger" disabled={isBusy} onClick={ban}>
          Ban {addedBy}
        </button>
      </div>
    </li>
  );
}

function Overview({ moderation }) {
  const { overview, isBusy, dismissReports, removeProject, ban, unban } = moderation;
  const { reportedProjects, bannedUsers } = overview;

  return (
    <>
      {reportedProjects.length === 0 && <p>Nothing to review. All reports are handled.</p>}
      <ul className="moderation-list">
        {reportedProjects.map((project) => (
          <ReportedProject
            key={project.id}
            project={project}
            isBusy={isBusy}
            onDismiss={dismissReports}
            onRemove={removeProject}
            onBan={ban}
          />
        ))}
      </ul>
      {bannedUsers.length > 0 && <h3>Banned people</h3>}
      <ul className="banned-list">
        {bannedUsers.map(({ id, login }) => (
          <li key={id}>
            {login}
            <button type="button" disabled={isBusy} onClick={() => unban(id)}>
              Lift ban
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ModerationDialog({ store, onClose }) {
  const moderation = useModeration(store);
  const { overview, error } = moderation;

  return (
    <Dialog title="Moderation" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      {overview && <Overview moderation={moderation} />}
      {!overview && !error && <p className="meta">Loading…</p>}
    </Dialog>
  );
}

import { useState } from 'react';
import { REPORT_REASONS } from '../../../shared/report-reasons.js';
import { useAction } from '../hooks/useAction.js';
import { projectName } from '../projects.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';

export function ReportDialog({ project, onSubmit, onClose }) {
  const [isSent, setIsSent] = useState(false);
  const { isBusy, error, run } = useAction();

  function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      await onSubmit(values);
      setIsSent(true);
    });
  }

  if (isSent) {
    return (
      <Dialog title="Report sent" onClose={onClose}>
        <p role="status">Thank you. An admin will take a look.</p>
      </Dialog>
    );
  }
  return (
    <Dialog title={project ? `Report ${projectName(project)}` : 'Report'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <fieldset className="reasons">
          <legend>What is wrong with it?</legend>
          {Object.entries(REPORT_REASONS).map(([reason, label]) => (
            <label key={reason}>
              <input type="radio" name="reason" value={reason} required />
              {label}
            </label>
          ))}
        </fieldset>
        <label>
          Details (optional)
          <textarea name="details" rows={3} maxLength={280} />
        </label>
        <ErrorText>{error}</ErrorText>
        <div className="actions">
          <button className="primary" disabled={isBusy}>
            Send report
          </button>
        </div>
      </form>
    </Dialog>
  );
}

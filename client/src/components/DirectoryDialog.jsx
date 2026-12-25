import { DEFAULT_FILTERS, SORT_ORDERS, filterProjects, listLanguages } from '../directory.js';
import { Dialog } from './Dialog.jsx';
import { ProjectList } from './ProjectList.jsx';
import { RoomSelect } from './RoomSelect.jsx';

function DirectoryFilters({ languages, filters, onChange }) {
  const update = (event) => onChange({ ...filters, [event.target.name]: event.target.value });

  return (
    <div className="directory-filters" role="search">
      <label>
        Search
        <input
          type="search"
          name="search"
          placeholder="Name, person or description"
          value={filters.search}
          onChange={update}
        />
      </label>
      <RoomSelect value={filters.room} onChange={update}>
        <option value="">Any</option>
      </RoomSelect>
      <label>
        Language
        <select name="language" value={filters.language} onChange={update}>
          <option value="">Any</option>
          {languages.map((language) => (
            <option key={language}>{language}</option>
          ))}
        </select>
      </label>
      <label>
        Sort by
        <select name="sort" value={filters.sort} onChange={update}>
          {Object.entries(SORT_ORDERS).map(([sort, { label }]) => (
            <option key={sort} value={sort}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function Results({ projects, filters, onPick, onClear }) {
  const matches = filterProjects(projects, filters);

  return (
    <>
      <p className="meta" role="status">
        {matches.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
      </p>
      <div className="directory-results">
        <ProjectList projects={matches} onPick={onPick} />
        {matches.length === 0 && (
          <>
            <p>No projects match.</p>
            <button type="button" onClick={onClear}>
              Clear filters
            </button>
          </>
        )}
      </div>
    </>
  );
}

/** Finds a project in the hall. Picking one passes it to `onPick`. */
export function DirectoryDialog({ projects, filters, onChangeFilters, onPick, onClose }) {
  const languages = listLanguages(projects);
  // The last project in the chosen language may have been removed.
  const language = languages.includes(filters.language) ? filters.language : '';
  const current = { ...filters, language };

  return (
    <Dialog title="Directory" onClose={onClose}>
      {projects.length === 0 ? (
        <p>No projects yet. Yours can be the first.</p>
      ) : (
        <>
          <DirectoryFilters languages={languages} filters={current} onChange={onChangeFilters} />
          <Results
            projects={projects}
            filters={current}
            onPick={onPick}
            onClear={() => onChangeFilters(DEFAULT_FILTERS)}
          />
        </>
      )}
    </Dialog>
  );
}

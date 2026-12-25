import { useState } from 'react';
import { filterChoices } from '../projects.js';

const SEARCH_FROM = 8;

function Choice({ choice, isChosen, onPick }) {
  const { url, repo, description, language, isFork, isOnDisplay } = choice;
  const details = [isOnDisplay && 'Already in the hall', language, isFork && 'Fork'];
  return (
    <label className="choice">
      <input
        type="radio"
        name="choice"
        checked={isChosen}
        disabled={isOnDisplay}
        onChange={() => onPick(url)}
      />
      <span>
        {repo ?? 'My profile'}
        <span className="meta">{details.filter(Boolean).join(' · ')}</span>
        {description && <span className="meta description">{description}</span>}
      </span>
    </label>
  );
}

/** Lets someone pick one of their own public repositories, or their profile. */
export function ProjectPicker({ choices, chosenUrl, onPick }) {
  const [search, setSearch] = useState('');
  const matches = filterChoices(choices, search, chosenUrl);

  return (
    <fieldset>
      <legend>Your public repositories</legend>
      {choices.length >= SEARCH_FROM && (
        <input
          type="search"
          aria-label="Search your repositories"
          placeholder="Search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          // Enter would send the whole form.
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        />
      )}
      <div className="choices">
        {matches.map((choice) => (
          <Choice
            key={choice.url}
            choice={choice}
            isChosen={choice.url === chosenUrl}
            onPick={onPick}
          />
        ))}
        {matches.length === 0 && <p className="meta">No repositories match.</p>}
      </div>
    </fieldset>
  );
}

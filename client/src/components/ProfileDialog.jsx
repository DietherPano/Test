import { ACHIEVEMENTS } from '../../../shared/achievements.js';
import { DEFAULT_LOOK } from '../../../shared/character.js';
import { BADGE_SPRITES } from '../art/badges.js';
import { visitorSprites } from '../art/visitor.js';
import { useProfile } from '../hooks/useProfile.js';
import { Dialog } from './Dialog.jsx';
import { ProjectList } from './ProjectList.jsx';
import { Sprite } from './Sprite.jsx';

/** Turns the database's UTC time, such as "2026-01-31 09:00:00", into "January 2026". */
function formatMonth(utcTime) {
  const date = new Date(`${utcTime.replace(' ', 'T')}Z`);
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
}

function Badges({ earned }) {
  const earnedIds = new Set(earned.map((achievement) => achievement.id));

  return (
    <ul className="badges">
      {ACHIEVEMENTS.map(({ id, name, description }) => {
        const isEarned = earnedIds.has(id);
        return (
          <li key={id} className={isEarned ? undefined : 'locked'}>
            <Sprite sprite={BADGE_SPRITES[id][isEarned ? 'earned' : 'locked']} scale={3} />
            <div>
              <strong>{name}</strong>
              <p className="meta">
                {description}
                {!isEarned && <span className="visually-hidden"> (not earned yet)</span>}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ProfileDetails({ profile, look, accountButtons, onPickSlot }) {
  const { login, projects, achievements, joinedAt } = profile;
  const totalLikes = projects.reduce((sum, project) => sum + project.likes, 0);

  return (
    <>
      <div className="profile-summary">
        <Sprite sprite={visitorSprites(look ?? DEFAULT_LOOK).down[0]} scale={5} />
        <div>
          <p>
            ♥ {totalLikes} on {projects.length} {projects.length === 1 ? 'project' : 'projects'}
          </p>
          <p className="meta">Here since {formatMonth(joinedAt)}</p>
          <a href={`https://github.com/${login}`} target="_blank" rel="noreferrer">
            github.com/{login}
          </a>
        </div>
      </div>
      {accountButtons}
      <h3>
        Achievements ({achievements.length} of {ACHIEVEMENTS.length})
      </h3>
      <Badges earned={achievements} />
      <h3>Projects</h3>
      {projects.length === 0 && <p className="meta">Nothing on display yet.</p>}
      <ProjectList projects={projects} onPick={onPickSlot} />
    </>
  );
}

/** `ownLook` is set when this is the visitor's own profile, which adds account buttons. */
export function ProfileDialog({ login, ownLook, onPickSlot, onEditLook, onSignOut, onClose }) {
  const { profile, error } = useProfile(login);
  const accountButtons = ownLook && (
    <div className="actions">
      <button type="button" onClick={onEditLook}>
        Change character
      </button>
      <button type="button" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  );

  return (
    <Dialog title={profile?.login ?? login} onClose={onClose}>
      {error && <p className="error">{error}</p>}
      {!profile && !error && <p className="meta">Loading…</p>}
      {profile ? (
        <ProfileDetails
          profile={profile}
          look={ownLook ?? profile.look}
          accountButtons={accountButtons}
          onPickSlot={onPickSlot}
        />
      ) : (
        accountButtons
      )}
    </Dialog>
  );
}

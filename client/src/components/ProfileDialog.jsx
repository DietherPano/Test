import { ACHIEVEMENTS } from '../../../shared/achievements.js';
import { DEFAULT_LOOK } from '../../../shared/character.js';
import { BADGE_SPRITES } from '../art/badges.js';
import { visitorSprites } from '../art/visitor.js';
import { useAction } from '../hooks/useAction.js';
import { useProfile } from '../hooks/useProfile.js';
import { confirmBan } from '../projects.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';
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
        <Sprite sprite={visitorSprites(look ?? DEFAULT_LOOK)['down-right'][0]} scale={5} />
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

function AccountButtons({ onEditLook, onSignOut }) {
  return (
    <div className="actions">
      <button type="button" onClick={onEditLook}>
        Change character
      </button>
      <button type="button" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  );
}

function BanButton({ login, onBan }) {
  const { isBusy, error, run } = useAction();

  return (
    <div className="actions">
      <ErrorText>{error}</ErrorText>
      <button
        type="button"
        className="danger"
        disabled={isBusy}
        onClick={() => confirmBan(login) && run(onBan)}
      >
        Ban {login}
      </button>
    </div>
  );
}

/**
 * `ownLook` is set when this is the visitor's own profile, which adds account buttons. `onBan` is
 * set when the visitor is an admin.
 */
export function ProfileDialog({ login, ownLook, onPickSlot, onBan, onClose, ...accountActions }) {
  const { profile, error } = useProfile(login);
  const accountButtons = ownLook && <AccountButtons {...accountActions} />;

  async function ban() {
    await onBan(profile.id);
    onClose();
  }

  if (!profile) {
    return (
      <Dialog title={login} onClose={onClose}>
        {error ? <ErrorText>{error}</ErrorText> : <p className="meta">Loading…</p>}
        {accountButtons}
      </Dialog>
    );
  }
  return (
    <Dialog title={profile.login} onClose={onClose}>
      <ProfileDetails
        profile={profile}
        look={ownLook ?? profile.look}
        accountButtons={accountButtons}
        onPickSlot={onPickSlot}
      />
      {onBan && !ownLook && <BanButton login={profile.login} onBan={ban} />}
    </Dialog>
  );
}

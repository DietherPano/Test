import { useEffect } from 'react';
import { ACHIEVEMENTS } from '../../../shared/achievements.js';
import { BADGE_SPRITES } from '../art/badges.js';
import { Sprite } from './Sprite.jsx';

const VISIBLE_MS = 6000;

/** Announces one new achievement. `onSeen(id)` should remove it, which brings up the next. */
export function AchievementToast({ id, onSeen, onOpen }) {
  const achievement = ACHIEVEMENTS.find((candidate) => candidate.id === id);

  useEffect(() => {
    // Repeats, so that a failed request is tried again.
    const timer = setInterval(() => onSeen(id), VISIBLE_MS);
    return () => clearInterval(timer);
  }, [id, onSeen]);

  if (!achievement) return null;
  return (
    <button type="button" className="achievement-toast" onClick={onOpen}>
      <Sprite sprite={BADGE_SPRITES[id].earned} scale={3} />
      <span role="status">
        Achievement earned
        <strong>{achievement.name}</strong>
      </span>
    </button>
  );
}

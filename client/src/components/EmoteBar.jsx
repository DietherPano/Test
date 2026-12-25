import { useEffect } from 'react';
import { EMOTES } from '../../../shared/live-protocol.js';

const LABELS = { wave: 'Wave', clap: 'Clap', heart: 'Heart' };

/** Emote buttons, which also work with the number keys. */
export function EmoteBar({ onEmote, isDisabled }) {
  useEffect(() => {
    if (isDisabled) return undefined;
    function handleKey(event) {
      const emote = EMOTES[Number(event.key) - 1];
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
      if (emote && !event.repeat && !hasModifier) onEmote(emote);
    }
    addEventListener('keydown', handleKey);
    return () => removeEventListener('keydown', handleKey);
  }, [onEmote, isDisabled]);

  return (
    <div className="emotes">
      <p className="hint">Walk with WASD or a click. E opens a pedestal. Try the doors.</p>
      {EMOTES.map((emote, index) => (
        <button key={emote} type="button" onClick={() => onEmote(emote)}>
          <kbd>{index + 1}</kbd> {LABELS[emote]}
        </button>
      ))}
    </div>
  );
}

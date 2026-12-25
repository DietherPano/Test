import { LOOK_OPTIONS } from '../../../shared/character.js';
import { visitorSprites } from '../art/visitor.js';
import { Dialog } from './Dialog.jsx';
import { Sprite } from './Sprite.jsx';

const PART_LABELS = { hair: 'Hair', skin: 'Skin', outfit: 'Outfit' };

function Preview({ look }) {
  const sprites = visitorSprites(look);
  return (
    <div className="character-preview">
      {['down-right', 'down-left', 'up-right'].map((direction) => (
        <Sprite key={direction} sprite={sprites[direction][0]} scale={5} />
      ))}
    </div>
  );
}

function PartPicker({ part, value, onPick }) {
  return (
    <fieldset>
      <legend>{PART_LABELS[part]}</legend>
      <div className="swatches">
        {Object.entries(LOOK_OPTIONS[part]).map(([name, [color]]) => (
          <input
            key={name}
            type="radio"
            name={part}
            aria-label={name}
            title={name}
            style={{ backgroundColor: color }}
            checked={name === value}
            onChange={() => onPick(name)}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function CharacterDialog({ look, onChange, onClose }) {
  return (
    <Dialog title="Your character" onClose={onClose}>
      <Preview look={look} />
      {Object.keys(LOOK_OPTIONS).map((part) => (
        <PartPicker
          key={part}
          part={part}
          value={look[part]}
          onPick={(name) => onChange({ ...look, [part]: name })}
        />
      ))}
    </Dialog>
  );
}

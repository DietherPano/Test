import { LOOK_OPTIONS, LOOK_SHAPES } from '../../../shared/character.js';
import { visitorSprites } from '../art/visitor.js';
import { Dialog } from './Dialog.jsx';
import { Sprite } from './Sprite.jsx';

const COLOR_LABELS = { hair: 'Hair color', skin: 'Skin', outfit: 'Outfit and hat color' };
const SHAPE_LABELS = { hairstyle: 'Hairstyle', hat: 'Hat', glasses: 'Glasses' };

function Preview({ look }) {
  const sprites = visitorSprites(look);
  return (
    <div className="character-preview">
      {['down-right', 'down-left', 'up-right'].map((direction) => (
        <Sprite key={direction} sprite={sprites[direction][0]} scale={4} />
      ))}
    </div>
  );
}

function ColorPicker({ part, value, onPick }) {
  return (
    <fieldset>
      <legend>{COLOR_LABELS[part]}</legend>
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

/** Shows every shape on the visitor's own character. */
function ShapePicker({ part, look, onPick }) {
  // A hat would hide the hairstyles.
  const model = part === 'hairstyle' ? { ...look, hat: 'none' } : look;
  return (
    <fieldset>
      <legend>{SHAPE_LABELS[part]}</legend>
      <div className="swatches">
        {LOOK_SHAPES[part].map((name) => (
          <label key={name} className="shape" title={name}>
            <input
              type="radio"
              name={part}
              aria-label={name}
              checked={name === look[part]}
              onChange={() => onPick(name)}
            />
            <Sprite
              sprite={visitorSprites({ ...model, [part]: name })['down-right'][0]}
              scale={2}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CharacterDialog({ look, onChange, onClose }) {
  return (
    <Dialog title="Your character" onClose={onClose}>
      <Preview look={look} />
      {Object.keys(LOOK_SHAPES).map((part) => (
        <ShapePicker
          key={part}
          part={part}
          look={look}
          onPick={(name) => onChange({ ...look, [part]: name })}
        />
      ))}
      {Object.keys(LOOK_OPTIONS).map((part) => (
        <ColorPicker
          key={part}
          part={part}
          value={look[part]}
          onPick={(name) => onChange({ ...look, [part]: name })}
        />
      ))}
    </Dialog>
  );
}

import { useEffect, useRef } from 'react';
import { LOOK_OPTIONS } from '../../../shared/character.js';
import { visitorSprites } from '../art/visitor.js';
import { Dialog } from './Dialog.jsx';

const PART_LABELS = { hair: 'Hair', skin: 'Skin', outfit: 'Outfit' };

function Preview({ look }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    const { down, right, up } = visitorSprites(look);
    ctx.clearRect(0, 0, 48, 16);
    [down, right, up].forEach(([standing], index) => ctx.drawImage(standing, 2 + index * 16, 0));
  }, [look]);

  return (
    <canvas ref={canvasRef} className="character-preview" width={48} height={16} aria-hidden />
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

import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';

/** Ways to get around, in the corner. The map also opens with M. */
export function HallMenu({ sound, isDisabled, onOpenMap, onStartTour, onOpenHelp }) {
  const isSoundOn = useSyncExternalStore(sound.subscribe, sound.isOn);
  const openMap = useEffectEvent(onOpenMap);

  useEffect(() => {
    if (isDisabled) return undefined;
    function handleKey(event) {
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
      if (event.code === 'KeyM' && !event.repeat && !hasModifier) openMap();
    }
    addEventListener('keydown', handleKey);
    return () => removeEventListener('keydown', handleKey);
  }, [isDisabled]);

  return (
    <nav className="hall-menu" aria-label="Getting around">
      <button type="button" onClick={onOpenMap}>
        Map
      </button>
      <button type="button" onClick={onStartTour}>
        Tour
      </button>
      <button type="button" aria-pressed={isSoundOn} onClick={sound.toggle}>
        Sound: {isSoundOn ? 'on' : 'off'}
      </button>
      <button type="button" onClick={onOpenHelp}>
        Help
      </button>
    </nav>
  );
}

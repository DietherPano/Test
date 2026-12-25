import { playEffect, startMusic } from './instruments.js';

const STORAGE_KEY = 'hall-sound';

function readSetting() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function saveSetting(isOn) {
  try {
    localStorage.setItem(STORAGE_KEY, isOn ? 'on' : 'off');
  } catch {
    // Storage is blocked: the choice still lasts until the page closes.
  }
}

/** Music and sound effects. Off until the visitor turns them on, and then remembered. */
export function createSound() {
  const listeners = new Set();
  let isOn = readSetting();
  let speaker = null; // { context, output }
  let stopMusic = null;

  function start() {
    if (!speaker) {
      const context = new AudioContext();
      const output = context.createGain();
      output.gain.value = 0.7;
      output.connect(context.destination);
      speaker = { context, output };
    }
    speaker.context.resume();
    stopMusic ??= startMusic(speaker);
  }

  function stop() {
    stopMusic?.();
    stopMusic = null;
    speaker?.context.suspend();
  }

  // Browsers only allow sound after the visitor has done something on the page.
  function startOnFirstUse() {
    removeEventListener('pointerdown', startOnFirstUse);
    removeEventListener('keydown', startOnFirstUse);
    if (isOn) start();
  }
  addEventListener('pointerdown', startOnFirstUse);
  addEventListener('keydown', startOnFirstUse);
  document.addEventListener('visibilitychange', () => {
    if (!speaker || !isOn) return;
    if (document.hidden) stop();
    else start();
  });

  return {
    isOn: () => isOn,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggle() {
      isOn = !isOn;
      saveSetting(isOn);
      if (isOn) start();
      else stop();
      listeners.forEach((listener) => listener());
    },
    play(name) {
      if (isOn && speaker?.context.state === 'running') playEffect(speaker, name);
    },
  };
}

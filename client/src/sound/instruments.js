// Every sound is made here from plain waves, so there is nothing to download.

const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784]; // C major pentatonic
const CHORDS = [
  [130.8, 196, 329.6],
  [110, 164.8, 261.6],
  [87.3, 174.6, 261.6],
  [98, 146.8, 246.9],
];
const CHORD_SECONDS = 8;
const BEAT_SECONDS = 0.5;
const NOTE_CHANCE = 0.42;

/** Plays one note that fades out. Times are in seconds from now. */
function playNote(
  { context, output },
  { frequency, slideTo, type = 'triangle', at = 0, attack = 0.01, length = 0.3, volume = 0.2 },
) {
  const start = context.currentTime + at;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + length);
}

const EFFECTS = {
  step: () => [{ frequency: 95 + Math.random() * 25, slideTo: 55, length: 0.07, volume: 0.1 }],
  door: () => [
    { frequency: 196, slideTo: 294, length: 0.35, volume: 0.12 },
    { frequency: 392, at: 0.12, length: 0.5, volume: 0.08 },
  ],
  like: () =>
    [659.3, 784, 1046.5].map((frequency, i) => ({
      frequency,
      at: i * 0.08,
      length: 0.4,
      volume: 0.14,
    })),
  emote: () => [{ frequency: 523.3, slideTo: 784, length: 0.18, volume: 0.12 }],
  achievement: () =>
    [523.3, 659.3, 784, 1046.5, 1318.5].map((frequency, i) => ({
      frequency,
      at: i * 0.11,
      length: 0.7,
      volume: 0.15,
    })),
  purr: () =>
    Array.from({ length: 14 }, (_, i) => ({
      frequency: 58,
      type: 'sawtooth',
      at: i * 0.055,
      length: 0.05,
      volume: 0.07,
    })),
};

export function playEffect(speaker, name) {
  EFFECTS[name]().forEach((note) => playNote(speaker, note));
}

/** Plays slow chords with a music box over them, never the same twice. Returns how to stop. */
export function startMusic(speaker) {
  let beat = 0;
  const beatsPerChord = CHORD_SECONDS / BEAT_SECONDS;

  function playBeat() {
    if (beat % beatsPerChord === 0) {
      for (const frequency of CHORDS[(beat / beatsPerChord) % CHORDS.length]) {
        playNote(speaker, {
          frequency,
          type: 'sine',
          attack: 2.5,
          length: CHORD_SECONDS + 1,
          volume: 0.05,
        });
      }
    }
    if (Math.random() < NOTE_CHANCE) {
      const frequency = NOTES[Math.floor(Math.random() * NOTES.length)] * 2;
      playNote(speaker, { frequency, length: 1.8, volume: 0.045 });
    }
    beat++;
  }
  const timer = setInterval(playBeat, BEAT_SECONDS * 1000);
  return () => clearInterval(timer);
}

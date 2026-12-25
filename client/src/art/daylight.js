// How the sky and the light in the hall change over the visitor's own day.
// `sky` is from top to bottom, `light` falls through the windows, and `shade` covers the hall
// where no lamp reaches.

const NIGHT = {
  name: 'night',
  sky: ['#17244c', '#22356a', '#33508a'],
  city: '#101a38',
  hasStars: true,
  orb: { color: '#fff3cf', y: 10, isMoon: true },
  light: '#b4c4ec',
  lightStrength: 1,
  shade: 'rgb(22 14 48 / .46)',
};
const DAWN = {
  name: 'dawn',
  sky: ['#5a5a9c', '#c9789a', '#ffc08a'],
  city: '#3a3560',
  hasStars: false,
  orb: { color: '#fff0c0', y: 25, isMoon: false },
  light: '#ffc9a0',
  lightStrength: 1.1,
  shade: 'rgb(60 24 56 / .32)',
};
const DAY = {
  name: 'day',
  sky: ['#4f9bd6', '#86c5ea', '#cdeaf3'],
  city: '#6f93b4',
  hasStars: false,
  orb: { color: '#fff6c8', y: 6, isMoon: false },
  light: '#fff0b8',
  lightStrength: 1.4,
  shade: 'rgb(52 34 40 / .16)',
};
const DUSK = {
  name: 'dusk',
  sky: ['#3b2f6e', '#a9486f', '#ff9a5c'],
  city: '#2a1f48',
  hasStars: true,
  orb: { color: '#ffd9a0', y: 25, isMoon: false },
  light: '#ff9f6e',
  lightStrength: 1.2,
  shade: 'rgb(48 16 48 / .38)',
};

/** The light at an hour of the day, from 0 to 23. */
export function daylightAt(hour) {
  if (hour >= 5 && hour < 8) return DAWN;
  if (hour >= 8 && hour < 17) return DAY;
  if (hour >= 17 && hour < 20) return DUSK;
  return NIGHT;
}

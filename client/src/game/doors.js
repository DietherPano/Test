// Which doors each room has. `tile` is where a door starts along its wall: a column for the back
// wall, and a row for the side wall. Every door is two tiles wide.

const BACK_TO_MAIN = [{ to: 'main', wall: 'side', tile: 4 }];

export const DOORS = {
  main: [
    { to: 'web', wall: 'side', tile: 8 },
    { to: 'games', wall: 'side', tile: 4 },
    { to: 'ai', wall: 'back', tile: 2 },
    { to: 'mobile', wall: 'back', tile: 17 },
  ],
  web: BACK_TO_MAIN,
  games: BACK_TO_MAIN,
  ai: BACK_TO_MAIN,
  mobile: BACK_TO_MAIN,
};

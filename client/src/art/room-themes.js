// How each room looks. `door` is the name over doors that lead to it.

export const ROOM_THEMES = {
  main: {
    sign: 'HALL OF ACHIEVEMENTS',
    door: 'MAIN HALL',
    backWall: { face: '#28525a', panel: '#2f5f67', top: '#3f7780' },
    sideWall: { face: '#1e4048', panel: '#234952', top: '#326069' },
    carpet: { edge: '#5e1f33', base: '#9c2f42', pattern: '#b8464f' },
  },
  web: {
    sign: 'WEB',
    door: 'WEB',
    backWall: { face: '#2f4a7a', panel: '#385689', top: '#4c6da3' },
    sideWall: { face: '#243a62', panel: '#2b446f', top: '#3b5787' },
    carpet: { edge: '#1c3a5c', base: '#2c6690', pattern: '#4584ab' },
  },
  games: {
    sign: 'GAMES',
    door: 'GAMES',
    backWall: { face: '#5a3566', panel: '#674074', top: '#80548d' },
    sideWall: { face: '#472951', panel: '#52325d', top: '#694475' },
    carpet: { edge: '#1d4a3a', base: '#2f7d55', pattern: '#4b9b6b' },
  },
  ai: {
    sign: 'AI',
    door: 'AI',
    backWall: { face: '#2f5c46', panel: '#386a52', top: '#4d8568' },
    sideWall: { face: '#244937', panel: '#2b5541', top: '#3c6c54' },
    carpet: { edge: '#3a2461', base: '#5f3f94', pattern: '#7a59ae' },
  },
  mobile: {
    sign: 'MOBILE',
    door: 'MOBILE',
    backWall: { face: '#7a4a35', panel: '#89563f', top: '#a56d51' },
    sideWall: { face: '#623a2a', panel: '#6f4532', top: '#885841' },
    carpet: { edge: '#1f4a50', base: '#2f7a7c', pattern: '#4c9896' },
  },
};

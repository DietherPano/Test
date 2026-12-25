// The hall is a flat map seen from a corner. Everything is stored in map positions, and these
// turn them into positions on screen. Map x runs down to the right and map y down to the left,
// so one 16 by 16 map tile becomes a diamond 32 pixels wide and 16 tall.

export const toScreen = (x, y) => ({ x: x - y, y: (x + y) / 2 });

export const toMap = (x, y) => ({ x: y + x / 2, y: y - x / 2 });

/** Turns a direction on screen, such as "straight up", into the matching direction on the map. */
export const toMapDirection = ({ dx, dy }) => ({ dx: dx + dy, dy: dy - dx });

import { ROOMS } from '../../../shared/rooms.js';

/** A list of rooms. Other props go to the `<select>`. `children` are extra options at the top. */
export function RoomSelect({ children, ...props }) {
  return (
    <label>
      Room
      <select name="room" {...props}>
        {children}
        {Object.entries(ROOMS).map(([room, name]) => (
          <option key={room} value={room}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

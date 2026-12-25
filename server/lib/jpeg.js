const START = 0xffd8;
const SEGMENT = 0xff;
const START_OF_SCAN = 0xda;
const SIZE_LENGTH = 9;
// Markers that carry the picture's size: C0 to CF, except these three.
const NOT_SIZE = [0xc4, 0xc8, 0xcc];

const isSizeMarker = (marker) => marker >= 0xc0 && marker <= 0xcf && !NOT_SIZE.includes(marker);

/**
 * Reads a JPEG's `{ width, height }` from its header, or returns null if it is not a JPEG. Checks
 * the contents, because a file's name and stated type can say anything.
 */
export function readJpegSize(data) {
  if (data.length < 2 || data.readUInt16BE(0) !== START) return null;
  let offset = 2;
  while (offset + SIZE_LENGTH <= data.length) {
    const marker = data[offset + 1];
    if (data[offset] !== SEGMENT || marker === START_OF_SCAN) return null;
    if (isSizeMarker(marker)) {
      return { width: data.readUInt16BE(offset + 7), height: data.readUInt16BE(offset + 5) };
    }
    offset += 2 + data.readUInt16BE(offset + 2);
  }
  return null;
}

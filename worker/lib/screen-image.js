// Screen uploads are re-encoded by canvas. Permit one still frame and its
// optional alpha plane only. Do not store arbitrary EXIF, ICC or trailing bytes.
export function isScreenWebp(input, width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      width > 2560 || height > 2560 || !(input instanceof Uint8Array) ||
      input.byteLength < 30 || input.byteLength > 6 * 1024 * 1024) return false;
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const u32 = i => view.getUint32(i, true);
  const u16 = i => view.getUint16(i, true);
  const u24 = i => u16(i) + 65536 * input[i + 2];
  const tag = i => String.fromCharCode(...input.subarray(i, i + 4));
  if (tag(0) !== 'RIFF' || tag(8) !== 'WEBP' || u32(4) + 8 !== input.length) return false;
  let extended = false, alpha = false;
  for (let i = 12; i + 8 <= input.length;) {
    const type = tag(i), size = u32(i + 4), start = i + 8, next = start + size + (size % 2);
    if (!size || next > input.length || (size % 2 && input[next-1] !== 0)) return false;
    if (type === 'VP8X') {
      if (i !== 12 || size !== 10 || (u32(start) & ~16) !== 0 ||
          u24(start+4)+1 !== width || u24(start+7)+1 !== height) return false;
      extended = true;
    } else if (type === 'ALPH') {
      if (!extended || alpha || size < 2 || (input[start] & 0xc0)) return false;
      alpha = true;
    } else if (type === 'VP8L') {
      if (alpha || next !== input.length || size <= 5 || input[start] !== 0x2f) return false;
      const bits = u32(start+1);
      return (bits >>> 29) === 0 && (bits & 16383)+1 === width && ((bits >>> 14) & 16383)+1 === height;
    } else if (type === 'VP8 ') {
      const frame = size > 10 && u24(start);
      return next === input.length && size > 10 && (frame & 1) === 0 && (frame & 16) !== 0 &&
        (frame >>> 5) < size - 10 && u24(start+3) === 0x2a019d &&
        (u16(start+6) & 16383) === width && (u16(start+8) & 16383) === height;
    } else return false;
    i = next;
  }
  return false;
}

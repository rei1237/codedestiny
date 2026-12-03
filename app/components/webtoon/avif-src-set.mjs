/**
 * Filenames use the requested export size. The encoder keeps smaller originals
 * at their native width, which is the width the browser needs in srcset.
 * @param {string} src
 * @param {number[]} widths
 * @param {number} originalWidth
 */
export function webtoonAvifSrcSet(src, widths, originalWidth) {
  return widths.map(width => `${src}-${width}.avif ${Math.min(width, originalWidth)}w`).join(', ');
}

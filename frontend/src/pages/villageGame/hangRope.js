const PARTS = 14;

/**
 * ჩამოკიდებულ თოკს ან აღვირს ხატავს ორ წერტილს შორის.
 *
 * @param {Phaser.GameObjects.Graphics} graphics
 * @param {{ width: number, color: number }} style
 * @param {{ x: number, y: number }} from
 * @param {{ x: number, y: number }} to
 * @param {number} sag - რამდენით ეშვება შუაში
 */
export const hangRope = (graphics, { width, color }, from, to, sag) => {
  const points = Array.from({ length: PARTS + 1 }, (_, index) => {
    const part = index / PARTS;
    return {
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part + 4 * sag * part * (1 - part),
    };
  });
  return graphics.clear().lineStyle(width, color).strokePoints(points);
};

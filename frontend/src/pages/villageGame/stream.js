const STEPS = 12;

// Catmull-Rom: რბილი მრუდი წერტილებზე. მიწის ნახატში მდინარეც ასეა მოხაზული.
const bend = (a, b, c, d, u) =>
  (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3) / 2;

const mix = (from, to, part) => from + (to - from) * part;

/**
 * createStream
 * კალაპოტი: მდინარის შუა ხაზი და სიგანე. ადგილი მასზე part-ით იზომება, 0-დან (სათავე) 1-მდე.
 *
 * @param {[number, number, number][]} points - x, y და სიგანე სათავიდან
 */
export const createStream = (points) => {
  const last = points.length - 1;
  const pointAt = (index) => points[Math.min(Math.max(index, 0), last)];
  const line = points.slice(0, -1).flatMap((_, index) =>
    Array.from({ length: STEPS }, (_step, step) => {
      const near = [index - 1, index, index + 1, index + 2].map(pointAt);
      const [x, y, width] = [0, 1, 2].map((axis) => bend(...near.map((point) => point[axis]), step / STEPS));
      return { x, y, width };
    }),
  );
  const [x, y, width] = points[last];
  line.push({ x, y, width });

  /** side: შუა ხაზიდან რამდენად გვერდზე, -1-დან 1-მდე, ნაპირიდან ნაპირამდე. */
  const at = (part, side = 0) => {
    const place = Math.min(Math.max(part, 0), 1) * (line.length - 1);
    const index = Math.min(Math.floor(place), line.length - 2);
    const [from, to] = [line[index], line[index + 1]];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const wide = mix(from.width, to.width, place - index);
    const shift = (side * wide) / 2 / length;
    return {
      x: mix(from.x, to.x, place - index) - (to.y - from.y) * shift,
      y: mix(from.y, to.y, place - index) + (to.x - from.x) * shift,
      width: wide,
    };
  };

  /** ზოლი სათავიდან part-მდე. sideAt(index) ამბობს, სად გადის მისი კიდე. */
  const band = (part, sideAt) => {
    const count = Math.max(Math.round(part * (line.length - 1)), 1);
    const edge = (sign) =>
      Array.from({ length: count + 1 }, (_, index) => at((part * index) / count, sign * sideAt(index)));
    return [...edge(-1), ...edge(1).reverse()];
  };

  return { at, band };
};

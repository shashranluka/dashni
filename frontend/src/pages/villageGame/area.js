/**
 * createArea
 * სავალი ადგილი: მრავალკუთხედები, რომელთა გარეთ პერსონაჟი ვერ გადის. დაბრკოლებები
 * მხოლოდ სწორი მართკუთხედებია, ქედი და მდინარის ნაპირი კი ირიბია. ნაწილები ერთმანეთს
 * თუ ფარავს, ერთიდან მეორეში გადასვლა შეიძლება: ასე აერთებს ხიდი ორ ნაპირს.
 *
 * @param {...[number, number][]} parts - თითო ნაწილის კუთხეები თანმიმდევრობით
 */
export const createArea = (...parts) => {
  const partEdges = parts.map((points) => points.map((from, index) => [from, points[(index + 1) % points.length]]));
  const allEdges = partEdges.flat();

  // წერტილიდან მარჯვნივ გავლებული სხივი კიდეებს კენტჯერ თუ კვეთს, წერტილი შიგნითაა.
  const isInside = ({ x, y }, edges) =>
    edges.filter(([[x1, y1], [x2, y2]]) => y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1).length % 2 === 1;

  const contains = (spot) => partEdges.some((edges) => isInside(spot, edges));

  const closestOnEdge = ({ x, y }, [[x1, y1], [x2, y2]]) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const part = Math.min(Math.max(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy), 0), 1);
    return { x: x1 + dx * part, y: y1 + dy * part };
  };

  /** იგივე წერტილი, თუ შიგნითაა, თუ არა — უახლოესი საზღვარზე. */
  const keep = ({ x, y }) => {
    if (contains({ x, y })) return { x, y };
    const distance = (spot) => Math.hypot(spot.x - x, spot.y - y);
    return allEdges.map((edge) => closestOnEdge({ x, y }, edge)).reduce((best, spot) => (distance(spot) < distance(best) ? spot : best));
  };

  return { contains, keep };
};

/**
 * createClimb
 * აღმართი: რამდენად მაღლაა მასზე მდგომი, 0-დან (ძირში) 1-მდე (უღელტეხილზე).
 *
 * @param {[number, number][]} path - აღმართის კუთხეები თანმიმდევრობით
 * @param {{ x: number, y: number }} top
 * @param {number} length - ძირიდან top-მდე
 */
export const createClimb = (path, top, length) => {
  const { contains } = createArea(path);
  return (spot) => (contains(spot) ? Math.max(1 - Math.hypot(spot.x - top.x, spot.y - top.y) / length, 0) : 0);
};

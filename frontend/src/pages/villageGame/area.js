// პირდაპირ ხაზს ამ ნაბიჯებით ვამოწმებთ. SLACK იმისთვისაა, რომ ზუსტად ნაპირზე გავლებული ხაზიც
// გასავლელად ჩაითვალოს.
const CHECK_STEP = 10;
const SLACK = 1;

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

  /** from-იდან to-მდე პირდაპირ გაივლის: შუაში მდინარე ან კლდე არ არის. */
  const isOpen = (from, to) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const count = Math.ceil(Math.hypot(dx, dy) / CHECK_STEP);
    for (let i = 1; i < count; i += 1) {
      const spot = { x: from.x + (dx * i) / count, y: from.y + (dy * i) / count };
      const kept = keep(spot);
      if (Math.hypot(kept.x - spot.x, kept.y - spot.y) > SLACK) return false;
    }
    return true;
  };

  return { contains, keep, isOpen };
};

/**
 * createClimb
 * აღმართი: რამდენად მაღლაა მასზე მდგომი, 0-დან (ძირში) 1-მდე (უღელტეხილზე).
 *
 * @param {[number, number][][]} parts - აღმართის ნაწილები, როგორც createArea-ში
 * @param {{ x: number, y: number }} top
 * @param {number} length - ძირიდან top-მდე
 */
export const createClimb = (parts, top, length) => {
  const { contains } = createArea(...parts);
  return (spot) => (contains(spot) ? Math.max(1 - Math.hypot(spot.x - top.x, spot.y - top.y) / length, 0) : 0);
};

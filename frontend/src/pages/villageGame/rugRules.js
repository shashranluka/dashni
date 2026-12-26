import { shuffle } from "./shuffle";

export const COLORS = ["red", "yellow", "green", "blue", "black", "white", "motley", "ash", "dun"];
export const COLUMNS = 5;
export const ROWS = 12;
// რამდენი ზოლის ძაფი ეტევა ერთ კოჭზე და რამდენი კოჭი ახვევს ერთდროულად: დასაწყისში და ყველაზე ბევრი.
export const SPOOL_SIZE = 3;
export const PLACES = 5;
export const MAX_PLACES = 8;
const PILES = 6;

const range = (count) => Array.from({ length: count }, (_, index) => index);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// ფარდაგი მარცხნივ და მარჯვნივ ერთნაირია: კიდის ზოლი ორჯერ მეორდება, შუასი ერთხელაა. ფერის ზოლები
// კოჭებზე ზუსტად რომ გადანაწილდეს, შუაში ფერი იმდენჯერ უნდა იყოს, რამდენიც კიდეზე რჩება სამეულების მერე.
const weave = () => {
  const edge = range(2 * ROWS).map(() => pickOne(COLORS));
  const middle = COLORS.flatMap((color) => range(edge.filter((other) => other === color).length % SPOOL_SIZE).map(() => color));
  while (middle.length < ROWS) middle.push(...Array(SPOOL_SIZE).fill(pickOne(COLORS)));
  // შუაში ვერ ეტევა ან რომელიმე ფერი ფარდაგს აკლია: თავიდან.
  if (middle.length > ROWS || new Set([...edge, ...middle]).size < COLORS.length) return weave();
  const [outer, inner] = [edge.slice(0, ROWS), edge.slice(ROWS)];
  return [outer, inner, shuffle(middle), inner, outer];
};

const isFull = (spool) => spool?.wound === SPOOL_SIZE;

/** რომელი კოჭი რომელი სვეტის ძაფს ახვევს ახლა. null, თუ თავისუფალი ბოლო არცერთ კოჭს არ ერგება. */
export const findPull = ({ places, rug }) => {
  for (const [place, spool] of places.entries()) {
    if (!spool || isFull(spool)) continue;
    // დარღვევა ქვემოდან იწყება. ერთი ფერის ორი ბოლოდან ის იხევა, რომელიც უფრო დაბლაა.
    const loose = range(COLUMNS).filter((column) => rug[column][rug[column].length - 1] === spool.color);
    if (loose.length > 0) return { place, column: loose.sort((a, b) => rug[b].length - rug[a].length)[0] };
  }
  return null;
};

/** აღარაფერი იხვევა და არც სავსე კოჭი დგას. */
export const isSettled = (game) => !findPull(game) && !game.places.some(isFull);

/** ერთი ნაბიჯი: სავსე კოჭები მიდის და ერთი ზოლის ძაფი კოჭზე გადადის. */
export const advance = (game) => {
  const pull = findPull(game);
  const places = game.places.map((spool, place) => {
    if (isFull(spool)) return null;
    return place === pull?.place ? { ...spool, wound: spool.wound + 1 } : spool;
  });
  const rug = game.rug.map((bands, column) => (column === pull?.column ? bands.slice(0, -1) : bands));
  return { ...game, places, rug };
};

/** კოჭი რიგიდან თავისუფალ ადგილზე გადადის. */
export const takeSpool = (game, pile) => {
  const place = game.places.indexOf(null);
  if (place < 0 || !game.piles[pile].length) return game;
  const [spool, ...rest] = game.piles[pile];
  return {
    ...game,
    places: game.places.map((other, index) => (index === place ? { ...spool, wound: 0 } : other)),
    piles: game.piles.map((spools, index) => (index === pile ? rest : spools)),
  };
};

/** ფერები, რომელთა კოჭიც ახლა საჭიროა: კიდეზე ჩანს და მათ ძაფს არავინ იხვევს. */
export const findNeeded = ({ places, rug }) =>
  rug
    .map((bands) => bands[bands.length - 1])
    .filter((color) => color && !places.some((spool) => spool?.color === color && !isFull(spool)));

/** კიდევ ერთი ადგილი და მასზე color ფერის კოჭი, რომელიც რიგში სხვების უკანაც შეიძლება იდგეს. */
export const addPlace = (game, color) => {
  const depths = game.piles.map((spools) => spools.findIndex((spool) => spool.color === color));
  const nearest = Math.min(...depths.filter((depth) => depth >= 0));
  const pile = depths.indexOf(nearest);
  const spool = game.piles[pile][nearest];
  return {
    ...game,
    places: [...game.places, { ...spool, wound: 0 }],
    piles: game.piles.map((spools, index) => (index === pile ? spools.filter((other) => other !== spool) : spools)),
  };
};

export const isUnravelled = ({ rug }) => rug.every((bands) => bands.length === 0);

export const isStuck = (game) => isSettled(game) && !game.places.includes(null);

const settle = (game) => (isSettled(game) ? game : settle(advance(game)));

// კოჭების რიგი, რომლითაც ფარდაგი ბოლომდე ირღვევა: ყოველ ჯერზე კიდეზე მოჩანს რომელიმე ფერი და მისი
// კოჭი დგება. null, თუ ყველა ადგილი გაივსო.
const findOrder = (rug) => {
  const bands = rug.flat();
  const left = shuffle(COLORS.flatMap((color) => range(bands.filter((other) => other === color).length / SPOOL_SIZE).map(() => color)));
  const order = [];
  let game = { rug, places: Array(PLACES).fill(null) };
  while (left.length > 0) {
    const loose = game.rug.map((column) => column[column.length - 1]);
    const [color] = left.splice(left.findIndex((other) => loose.includes(other)), 1);
    order.push(color);
    game = settle(takeSpool({ ...game, piles: [[{ color }]] }, 0));
    if (isStuck(game)) return null;
  }
  return order;
};

/** ახალი ფარდაგი და მისთვის საკმარისი კოჭები ექვს რიგად. რიგიდან მხოლოდ პირველი კოჭი აიღება. */
export const hangRug = () => {
  const rug = weave();
  const order = findOrder(rug);
  // რაც პირველივე ცდაზე ვერ დაირღვა, მოთამაშისთვისაც ძალიან რთული იქნებოდა: სხვა იქსოვება.
  if (!order) return hangRug();
  const piles = range(PILES).map(() => []);
  order.forEach((color, id) => pickOne(piles.filter(({ length }) => length <= id / PILES)).push({ id, color }));
  return { rug, piles, places: Array(PLACES).fill(null) };
};

// თამაშის შიგთავსი: რუკა, საგნები და სიტყვები. ახალი საგნის დასამატებლად
// საკმარისია ITEMS-ში ჩანაწერი და villageArt.js-ში იმავე id-ის ნახატი.
//
// x, y არის წერტილი, სადაც საგანი მიწას ეხება. body მის ძირთან არსებული
// მართკუთხედია, რომელშიც პერსონაჟი ვერ გაივლის.

export const WORLD = { width: 1600, height: 1100 };

export const HERO_START = { x: 800, y: 660 };

export const ITEMS = [
  { id: "cauldron", word: "ჰერწ", translation: "ქვაბი", x: 590, y: 440, body: { width: 70, height: 24 } },
  { id: "fire", word: "წე", translation: "ცეცხლი", x: 890, y: 350, body: { width: 80, height: 26 } },
  { id: "bird", word: "ჰ̧აწუკ", translation: "ჩიტი", x: 1330, y: 690, body: { width: 74, height: 26 } },
  { id: "strawberry", word: "მარწყვ", translation: "მარწყვი", x: 330, y: 880, body: { width: 90, height: 26 } },
  { id: "bear", word: "ჩა", translation: "დათვი", x: 1230, y: 1000, body: { width: 84, height: 28 } },
];

// სიტყვები, რომლებიც მხოლოდ არასწორ პასუხებად გამოჩნდება.
const EXTRA_WORDS = ["ქოხ", "კალათ", "აკვან", "მოთთ"];

const OPTION_COUNT = 3;

const TREE_BODY = { width: 26, height: 14 };

const TREES = [
  [70, 190], [170, 130], [560, 150], [660, 110], [780, 170], [1240, 150], [1350, 210], [1470, 140], [1540, 260],
  [60, 560], [110, 700], [80, 960], [190, 1050], [480, 1040], [600, 960], [700, 1060],
  [900, 1050], [1000, 960], [1080, 1070], [1400, 1060], [1510, 960], [1420, 900], [1550, 780], [1530, 520], [1420, 460],
  [1040, 560], [540, 690], [250, 640],
];

export const SCENERY = [
  { image: "hut", x: 390, y: 400, body: { width: 156, height: 50 } },
  { image: "tower", x: 200, y: 370, body: { width: 104, height: 40 } },
  { image: "tower", x: 1100, y: 360, body: { width: 104, height: 40 } },
  ...TREES.map(([x, y]) => ({ image: "tree", x, y, body: TREE_BODY })),
];

const shuffle = (list) => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

// სწორი პასუხი და შემთხვევით არჩეული არასწორები, არეული თანმიმდევრობით.
export const pickOptions = (item) => {
  const others = [...ITEMS.map(({ word }) => word), ...EXTRA_WORDS].filter((word) => word !== item.word);
  return shuffle([item.word, ...shuffle(others).slice(0, OPTION_COUNT - 1)]);
};

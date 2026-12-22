// მთა: ქედს ზემოთ, კოშკებთან.
import { DOG, HORSE } from "./animals";
import { createArea } from "./area";
import { cutWorld } from "./worldMap";

const ITEMS = [
  { id: "mountain", word: "ლამ", translation: "მთა", x: 1530, y: 300, body: { width: 230, height: 44 } },
  { id: "ridge", word: "დუყ", translation: "ქედი", x: 1735, y: 905, body: { width: 180, height: 28 } },
  { id: "rock", word: "კმატ", translation: "კლდე", x: 2510, y: 850, body: { width: 104, height: 32 } },
  { id: "snow", word: "ლავ", translation: "თოვლი", x: 2370, y: 330, body: { width: 120, height: 26 } },
  { ...HORSE, x: 2110, y: 860 },
  { ...DOG, x: 1590, y: 560 },
  // „ჟე“ კრებითი სახელია, ამიტომ ნახატზე რამდენიმე ცხვარია.
  { id: "sheep", word: "ჟე", translation: "ცხვარი", x: 2430, y: 560, body: { width: 110, height: 26 } },
  { id: "goat", word: "გაზან", translation: "თხა", x: 2300, y: 960, body: { width: 76, height: 22 } },
  { id: "bear", word: "ჩა", translation: "დათვი", x: 1230, y: 440, body: { width: 84, height: 28 } },
];

const STONE_SPOTS = [
  [2230, 200], [1720, 210], [1260, 230], [1110, 320], [1450, 360], [1750, 410], [2420, 440], [2600, 470], [2100, 500],
  [1180, 510], [1420, 530], [2240, 600], [2320, 760], [1490, 790], [1930, 850], [2150, 960],
];

export const MOUNTAIN = {
  id: "mountain",
  ...cutWorld({ x: 880, y: 0, width: 2000, height: 1240 }),
  area: createArea([
    // გადასასვლელი
    [1350, 760], [1400, 660],
    [1140, 600], [1030, 320], [1310, 90], [2130, 90], [2660, 370], [2650, 800], [2370, 1080], [1750, 960],
    // გადასასვლელი
    [1600, 780], [1450, 870],
  ]),
  heroStart: { x: 1800, y: 620 },
  items: ITEMS,
  doors: [],
  stoneSpots: STONE_SPOTS.map(([x, y]) => ({ x, y })),
};

// მთა: ქედს ზემოთ, კოშკებთან.
import { DOG, HORSE } from "./animals";
import { createArea, createClimb } from "./area";
import { cutWorld } from "./worldMap";

const ITEMS = [
  { id: "mountain", word: "ლამ", translation: "მთა", x: 1530, y: 300, body: { width: 230, height: 44 } },
  { id: "ridge", word: "დუყ", translation: "ქედი", x: 1750, y: 815, body: { width: 180, height: 28 } },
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
  [2230, 200], [1720, 210], [1260, 230], [1120, 350], [1450, 360], [1750, 410], [2420, 440], [2600, 470], [2100, 500],
  [1210, 540], [1420, 530], [2240, 600], [2320, 760], [1480, 660], [1930, 850], [2150, 960],
];

// გზა ხიდიდან უღელტეხილის ლოდებამდე.
const CLIMB = [
  [1293, 915], [1325, 893], [1363, 853], [1364, 793], [1331, 747], [1281, 723], [1229, 705], [1175, 686], [1115, 658],
  [1043, 613], [974, 559], [923, 501], [880, 437], [843, 376], [824, 329], [830, 296], [843, 267], [767, 233], [749, 274],
  [740, 341], [768, 414], [810, 483], [856, 552], [916, 621], [995, 682], [1075, 732], [1143, 763], [1201, 785],
  [1251, 801], [1281, 815], [1272, 828], [1247, 845],
];

export const MOUNTAIN = {
  id: "mountain",
  ...cutWorld({ x: 640, y: 0, width: 2240, height: 1240 }),
  area: createArea(
    [
      [1190, 600], [1030, 320], [1310, 90], [2130, 90], [2660, 370], [2650, 800], [2370, 1080], [1750, 875],
      [1600, 750], [1480, 735], [1330, 680],
    ],
    // ხიდი
    [[790, 220], [1160, 220], [1160, 286], [790, 286]],
    CLIMB,
  ),
  climb: createClimb(CLIMB, { x: 1300, y: 890 }, 800),
  heroStart: { x: 1800, y: 620 },
  items: ITEMS,
  doors: [],
  stoneSpots: STONE_SPOTS.map(([x, y]) => ({ x, y })),
};

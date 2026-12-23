// მთა: ქედს ზემოთ, დანგრეულ კოშკებთან. დათვი მდინარის გაღმაა, ჩატეხილ ხიდთან.
import { DOG, HORSE } from "./animals";
import { createArea, createClimb } from "./area";
import { AXE, BROKEN_BRIDGE, createTimber } from "./bridgeParts";
import { cutWorld } from "./worldMap";

const SHEEP_BODY = { width: 54, height: 18 };
const ROCK = { x: 2510, y: 850 };

const ITEMS = [
  { id: "mountain", word: "ლამ", translation: "მთა", x: 1530, y: 300, body: { width: 230, height: 44 } },
  // შტო, რომელიც მთავარ ქედს უერთდება. მიწაზეც ხატია და ეს ნახატი ზუსტად ზედ ედება.
  { id: "ridge", word: "დუყ", translation: "ქედი", x: 1795, y: 872, body: { width: 200, height: 70 } },
  {
    id: "rock",
    word: "კმატ",
    translation: "კლდე",
    reward: "სახლის ასაშენებლად აქედან ქვები უნდა მოამტვრიო. ამისთვის ურო იპოვე.",
    action: "მოამტვრიე ქვა",
    ...ROCK,
    body: { width: 104, height: 32 },
  },
  {
    id: "hammer",
    word: "ყაკ",
    translation: "ურო",
    reward: "აიღე და კლდიდან ქვები მოამტვრიე: მათით სახლს ააშენებ.",
    action: "აიღე ურო",
    isHidden: true,
    body: { width: 34, height: 10 },
  },
  {
    id: "block",
    word: "ჴერ",
    translation: "ქვა",
    reward: "აიღე და იქ მიიტანე, სადაც სახლისთვის ადგილია მონიშნული: სამი ქვა სჭირდება. თუ გინდა, კოშკებსაც აღადგენ, თითოს ორი ქვით.",
    action: "აიღე ქვა",
    requires: "quarrying",
    x: ROCK.x - 60,
    y: ROCK.y + 22,
    body: { width: 34, height: 12 },
  },
  { id: "snow", word: "ლავ", translation: "თოვლი", x: 2370, y: 330, body: { width: 120, height: 26 } },
  { ...HORSE, x: 2010, y: 835 },
  { ...DOG, x: 1590, y: 560 },
  {
    id: "sheep",
    word: "ჟე",
    translation: "ცხვარი",
    reward: "ცხვრები გაფანტულია. ძაღლის დახმარებით შეკრიბე და სადგომში შერეკე: ისინი ძაღლს გაურბიან.",
    x: 2140,
    y: 630,
    body: SHEEP_BODY,
  },
  // extraImages: წინა ღობე, ღია და დაკეტილი ჭიშკრით.
  {
    id: "fold",
    word: "ნაწიდარ",
    translation: "ცხვრის სადგომი",
    reward: "აქ ხუთივე ცხვარი უნდა შემორეკო: ძაღლი უკნიდან მიუყენე.",
    extraImages: ["foldopen", "foldclosed"],
    isOpen: true,
    x: 2390,
    y: 620,
    body: { width: 284, height: 100 },
  },
  { id: "goat", word: "გაზან", translation: "თხა", x: 2355, y: 965, body: { width: 76, height: 22 } },
  AXE,
  { ...BROKEN_BRIDGE, x: 930, y: 298 },
  { id: "bear", word: "ჩა", translation: "დათვი", x: 745, y: 180, body: { width: 104, height: 26 } },
];

// დანარჩენი ცხვრები: სიტყვა მხოლოდ ერთს აწერია, რადგან „ჟე“ კრებითი სახელია.
const FLOCK = [[1640, 370], [2235, 330], [2050, 195], [1580, 690]].map(([x, y], index) => ({
  id: `sheep${index + 2}`,
  image: "sheep",
  x,
  y,
  body: SHEEP_BODY,
}));

// რასაც ბიჭი კლდიდან მომტვრეული ქვებით აშენებს: სად იქნება სახლი და ნახევრად დანგრეული
// კოშკები. extraImages: როგორი ხდება თითო ქვის შემდეგ.
const STONEWORK = { action: "დადე ქვა", body: { width: 112, height: 40 } };
const TO_BUILD = [
  { ...STONEWORK, id: "site", extraImages: ["footing", "walls", "cottage"], x: 2190, y: 870, body: { width: 150, height: 44 } },
  { ...STONEWORK, id: "lowtower", extraImages: ["lowwalls", "lowwhole"], x: 2110, y: 410 },
  { ...STONEWORK, id: "tower", extraImages: ["towerwalls", "towerwhole"], x: 1930, y: 340 },
];

const STONE_SPOTS = [
  [1720, 140], [2230, 200], [1260, 230], [1770, 330], [1480, 380], [1120, 390], [2280, 410], [2620, 420], [1860, 440],
  [2490, 440], [1720, 450], [1980, 490], [2100, 500], [1420, 530], [1210, 540], [1320, 610], [1440, 630], [2600, 750],
  [2320, 760], [2150, 960],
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
    // დათვის მდელო
    [[700, 118], [800, 100], [815, 232], [790, 262], [735, 262], [690, 190]],
    CLIMB,
  ),
  climb: createClimb(CLIMB, { x: 1300, y: 890 }, 800),
  heroStart: { x: 1800, y: 620 },
  items: ITEMS,
  jobs: [...FLOCK, ...TO_BUILD, ...createTimber({ x: 1210, y: 400 }, { tree: "tree", stump: "sprucestump", log: "sprucelog" })],
  chores: ["herding", "site"],
  extras: ["lowtower", "tower"],
  doors: [],
  stoneSpots: STONE_SPOTS.map(([x, y]) => ({ x, y })),
};

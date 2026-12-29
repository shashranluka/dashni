// მთა: ქედს ზემოთ, დანგრეულ კოშკებთან. დათვი მდინარის გაღმაა, უბრალო ხიდთან. გაწმენდილი
// უღელტეხილით ბიჭი ბარის მარჯვენა ნაპირზე ჩადის: იქ მგელია და ჩატეხილი ხიდი, რომელსაც
// გაღმიდან გოგოც აკეთებს.
import { DOG, HORSE } from "./animals";
import { createArea, createClimb } from "./area";
import { BRIDGE, createTimber, createTree, LONG_BRIDGE } from "./bridgeParts";
import { PARTNER } from "./heroes";
import {
  BRIDGE_WALK,
  climbSlope,
  LOWLAND_BRIDGE,
  LOWLAND_SIGHTS,
  LOWLAND_TIMBER,
  RIGHT_BANK,
  SLOPE,
  WOLF,
} from "./lowlandMap";
import { AVALANCHE, BOULDERS, cutWorld } from "./worldMap";

const SHEEP_BODY = { width: 54, height: 18 };
const ROCK = { x: 2510, y: 850 };
const FOLD = { x: 2390, y: 620 };
const CHEESERY = { x: 2150, y: 590 };

// ხეები და მორები, რომლებიც ბარის ხიდს სჭირდება.
const LOWLAND_BRIDGE_WOOD = [
  { timber: "lowtimber1", logs: ["lowlog1", "lowlog2"] },
  { timber: "lowtimber2", logs: ["lowlog3", "lowlog4"] },
];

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
    reward: "აიღე და კლდიდან ქვები მოამტვრიე: მათით სახლს ააშენებ. ურო უღელტეხილზე ლოდების დასამტვრევადაც გამოგადგება.",
    action: "აიღე ურო",
    isHidden: true,
    body: { width: 34, height: 10 },
  },
  {
    id: "block",
    word: "ჴერ",
    translation: "ქვა",
    reward: "ხელში სამ ქვამდე დაეტევა, მაგრამ რაც მეტია, მით ნელა ივლი. იქ მიიტანე, სადაც სახლისთვის ადგილია მონიშნული: 18 ქვა სჭირდება. თუ გინდა, კოშკებსაც აღადგენ, თითოს 9 ქვით. კედლებს მერე ხის ძელებითა და სიპი ქვით გადახურავ.",
    action: "აიღე ქვა",
    requires: "quarrying",
    x: ROCK.x - 60,
    y: ROCK.y + 22,
    body: { width: 34, height: 12 },
  },
  { id: "snow", word: "ლავ", translation: "თოვლი", x: 2370, y: 330, body: { width: 120, height: 26 } },
  { ...HORSE, x: 2010, y: 835 },
  // extraImages: ერთი თვალი და უნაგირზე გადებული თასმა, როცა ცხენს ჰკიდია.
  {
    id: "saddlebag",
    word: "თაჲლზი",
    translation: "ხურჯინი",
    reward: "აიღე და ცხენს აჰკიდე: შიგ ცხრა ქვა ჩაეტევა და მშენებლობაზე ერთად წაიღებ. სახელი ცხენსაც უნდა ეწეროს.",
    action: "აიღე ხურჯინი",
    extraImages: ["pouch", "strap"],
    x: 1880,
    y: 730,
    body: { width: 56, height: 14 },
  },
  { ...DOG, x: 1590, y: 560 },
  {
    id: "sheep",
    word: "ჟე",
    translation: "ცხვარი",
    reward: "ცხვრები გაფანტულია. ძაღლის დახმარებით შეკრიბე და სადგომში შერეკე: ისინი ძაღლს გაურბიან.",
    x: 2240,
    y: 705,
    body: SHEEP_BODY,
  },
  // extraImages: წინა ღობე, ღია და დაკეტილი ჭიშკრით.
  {
    id: "fold",
    word: "ნაწიდარ",
    translation: "ცხვრის სადგომი",
    reward: "აქ ხუთივე ცხვარი უნდა შემორეკო: ძაღლი უკნიდან მიუყენე. მერე, როცა გვერდით საყველე აშენდება, მოწველი კიდეც.",
    action: "მოწველე ცხვარი",
    extraImages: ["foldopen", "foldclosed"],
    isOpen: true,
    ...FOLD,
    body: { width: 284, height: 100 },
  },
  {
    id: "guda",
    word: "ბჵაკან",
    translation: "გუდა",
    reward: "ყველი გუდაში ინახება. როცა საყველე აშენდება, აიღე და იქ მიიტანე.",
    action: "აიღე გუდა",
    x: 1690,
    y: 700,
    body: { width: 44, height: 14 },
  },
  // ჭიშკართან, სადაც ცხვრის მოწველისას კასრი დგას.
  {
    id: "milk",
    word: "შურ",
    translation: "რძე",
    reward: "აიღე და საყველეში მიიტანე. ყველს გუდაც სჭირდება.",
    action: "აიღე რძე",
    requires: "milking",
    x: FOLD.x - 34,
    y: FOLD.y + 42,
    body: { width: 24, height: 10 },
  },
  {
    id: "gudacheese",
    word: "ნაჩხ",
    translation: "ყველი",
    requires: "cheesemaking",
    x: CHEESERY.x + 22,
    y: CHEESERY.y + 28,
    body: { width: 48, height: 14 },
  },
  {
    id: "slate",
    word: "აჲყი̆",
    translation: "სიპი ქვა",
    reward: "როცა კედლებს ხის სახურავი დაედგმება, აქედან სიპი ქვები წაიღე და ზედ დააწყვე: წვიმა შიგნით აღარ ჩავა.",
    action: "აიღე სიპი ქვები",
    x: 2425,
    y: 780,
    body: { width: 66, height: 16 },
  },
  // წვიმა მაშინ იწყება, როცა სახლი გადახურულია. extraImages: წვეთები მთელი მთისთვის.
  {
    id: "rain",
    word: "ყარ",
    translation: "წვიმა",
    reward: "ახლა გადაიღებს. მაგრამ ამდენი წვიმის მერე მთიდან ღვარცოფი წამოვა და მანამ იდენს, სანამ სახელს არ დააწერ. ხიდთან მიდი, მდინარის ნაპირზე.",
    requires: "site",
    extraImages: ["rainfall"],
    x: 2247,
    y: 990,
    body: { width: 90, height: 14 },
  },
  // ნაპირზე გადმოსული ტალახი. extraImages: ლოდი, რომელიც ღვარცოფს მოაქვს.
  {
    id: "mudflow",
    word: "ღორ",
    translation: "ღვარცოფი",
    reward: "ახლა ღვარცოფი ჩაცხრება და მდინარე ისევ დაიწმინდება.",
    requires: "flooding",
    extraImages: ["mudrock"],
    x: 1110,
    y: 512,
    body: { width: 90, height: 16 },
  },
  { id: "goat", word: "გაზან", translation: "თხა", x: 2355, y: 965, body: { width: 76, height: 22 } },
  {
    id: "axe",
    word: "დიკ",
    translation: "ცული",
    reward: "აიღე: სახურავების ძელები ხისაა, ხე უნდა მოჭრა და მორი დათალო. ძელებით საყველესაც ააშენებ, ცხვრის სადგომის გვერდით. ნიშნიანი ხე კი ბარის ხიდს სჭირდება.",
    action: "აიღე ცული",
    isHidden: true,
    body: { width: 34, height: 10 },
  },
  // უბრალო მორების ხიდი. isCrossable: ზედ თავიდანვე გადიან.
  { ...BRIDGE, id: "logbridge", isCrossable: true, x: 930, y: 298 },
  // extraImages: ყოველი მიდგომის მერე ნაკლები თოვლია, ბოლოს კი მხოლოდ გზისპირებზე რჩება.
  {
    ...AVALANCHE,
    word: "ჰ̧ეტტ",
    translation: "ზვავი",
    reward: "ზვავმა გზა ჩახერგა. ნიჩბით გაწმინდე. მის უკან, უღელტეხილზე, ლოდებია: ისინი უროთი დაამტვრიე. მერე გზა ბარში ჩაგიყვანს.",
    action: "გაწმინდე ზვავი",
    extraImages: ["avalanche1", "avalanche2"],
  },
  {
    id: "shovel",
    word: "ჴეტ",
    translation: "ნიჩაბი",
    reward: "აიღე: ხიდის გაღმა, უღელტეხილის გზაზე, ზვავი ჩამოწოლილა.",
    action: "აიღე ნიჩაბი",
    x: 1685,
    y: 196,
    body: { width: 34, height: 10 },
  },
  {
    id: "wolf",
    word: "ბჵორწ",
    translation: "მგელი",
    reward: "აქვე ბარის ხიდი ჩატეხილია. გოგო გაღმა გელოდება: ნიშნიანი ხე მოჭერი, მორი ცხენს მოათრევინე და ხიდი ერთად შეაკეთეთ.",
    ...WOLF,
  },
  { id: "bear", word: "ჩა", translation: "დათვი", x: 745, y: 180, body: { width: 62, height: 16 } },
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
// კოშკები. stones: რამდენი ქვა სჭირდება. extraImages: კედლები, მერე როგორი ხდება
// ძელების თითო შეკვრის შემდეგ და ბოლოს სიპი ქვით გადახურული. wallTop: კედლების ნახატში რა
// სიმაღლეზეა მათი თავი. rows: სიპი ქვის რამდენი რიგი ეწყობა სახურავზე.
const STONEWORK = { action: "დადე ქვა", stones: 9, rows: 4, body: { width: 112, height: 40 } };
const TO_BUILD = [
  {
    ...STONEWORK,
    id: "site",
    stones: 18,
    rows: 5,
    extraImages: ["walls", "rafters", "battens", "cottage"],
    wallTop: 74,
    x: 2190,
    y: 870,
    body: { width: 150, height: 44 },
  },
  { ...STONEWORK, id: "lowtower", extraImages: ["lowwalls", "lowframe", "lowwhole"], wallTop: 14, x: 2110, y: 410 },
  { ...STONEWORK, id: "tower", extraImages: ["towerwalls", "towerframe", "towerwhole"], wallTop: 12, x: 1930, y: 340 },
];

// საყველე ცხვრის სადგომის გვერდით და კასრი, რომელიც აშენების მერე ჩნდება. extraImages: როგორი
// ხდება ძელების თითო შეკვრის შემდეგ.
const CHEESE_PLACE = [
  {
    id: "cheesery",
    image: "cheeserysite",
    extraImages: ["cheeseryframe", "cheesery"],
    action: "ჩაასხი რძე",
    ...CHEESERY,
    body: { width: 150, height: 44 },
  },
  {
    id: "pail",
    image: "barrel",
    action: "აიღე კასრი",
    requires: "cheesery",
    x: CHEESERY.x - 70,
    y: CHEESERY.y + 14,
    body: { width: 24, height: 10 },
  },
];

// ნაძვები ძელებისთვის: თითო ერთ შეკვრას იძლევა. სახლსა და საყველეს ორ-ორი სჭირდება, კოშკებს თითო.
const SPRUCES = [
  [2010, 640, -1], [2600, 700, -1], [2560, 390, -1], [1820, 250, -1], [2170, 165, -1], [1320, 570, -1],
];
const WOOD = SPRUCES.flatMap(([x, y, falls], index) => {
  const id = `spruce${index + 1}`;
  return [
    createTree({ id, falls, x, y }),
    {
      id: `beams${index + 1}`,
      image: "sprucelog",
      extraImages: ["beams"],
      action: "დათალე მორი",
      requires: id,
      isWood: true,
      isTowed: true,
      x: x + falls * 90,
      y: y - 12,
      body: { width: 104, height: 20 },
    },
  ];
});

// ბარის ხიდი. სიტყვა მთის ხიდს უკვე აწერია. extraImages: ჯერ მორები დევს, მერე ფიცრებიც ემატება.
// planks: სად აწყვია ფიცრები. partner: გოგო მეორე ნაპირზე, თავისი ცხენით.
const LONG_LOG = { image: "longlog", length: 160 };
// თითო ხის მორები თავის ადგილზეა, თუნდაც ორივე ხე ერთად მოიჭრას.
const LOG_ROWS = [[-12, 28], [-20, 82]];
const MENDING = [
  {
    id: "lowbridge",
    ...LONG_BRIDGE,
    image: LONG_BRIDGE.brokenImage,
    extraImages: ["longbeams", "longplanks1", "longplanks2", "planks", "rope"],
    action: "მოაბი თოკი",
    // ზემოდან ქვემოთ: ასე მორის ნიშანი სხვა მორს არ ეხატება.
    needs: ["lowlog3", "lowlog1", "lowlog2", "lowlog4"],
    planks: { x: 1905, y: 1572 },
    partner: {
      id: PARTNER.id,
      x: 1430,
      y: 1606,
      horse: { x: 1330, y: 1628 },
    },
    isRemembered: true,
    ...LOWLAND_BRIDGE,
  },
  ...LOWLAND_TIMBER.flatMap((tree, index) =>
    createTimber(tree, LOWLAND_BRIDGE_WOOD[index], { ...LONG_LOG, rows: LOG_ROWS[index] }),
  ),
];

const STONE_SPOTS = [
  [1720, 140], [2270, 200], [1260, 230], [1340, 280], [1770, 330], [1480, 380], [1120, 390], [2280, 410], [1860, 440],
  [2440, 440], [1675, 450], [1220, 470], [1780, 490], [1980, 490], [2620, 490], [1420, 530], [2585, 558], [1320, 610],
  [1440, 630], [1480, 700], [2600, 750], [2320, 760], [2040, 890], [2150, 960],
  [1690, 620], [2350, 880],
];

// გზა ხიდიდან უღელტეხილამდე.
const CLIMB = [
  [1293, 915], [1325, 893], [1363, 853], [1364, 793], [1331, 747], [1281, 723], [1229, 705], [1175, 686], [1115, 658],
  [1043, 613], [974, 559], [923, 501], [880, 437], [843, 376], [824, 329], [830, 296], [843, 267], [767, 233], [749, 274],
  [740, 341], [768, 414], [810, 483], [856, 552], [916, 621], [995, 682], [1075, 732], [1143, 763], [1201, 785],
  [1251, 801], [1281, 815], [1272, 828], [1247, 845],
];

// უღელტეხილი, ლოდებით ჩახერგილი.
const PASS = [
  [1236, 896], [1248, 924], [1262, 946], [1285, 967], [1313, 979], [1361, 988], [1400, 1007], [1448, 1041],
  [1487, 1074], [1543, 1022], [1513, 995], [1469, 962], [1411, 926], [1354, 910], [1325, 903], [1316, 888],
  [1304, 864],
];

// მდინარე ხიდის ქვეშ: x, y და სიგანე სათავიდან. მიწის ნახატშიც ზუსტად აქ მიედინება.
const RIVER = [
  [1195, 660, 22], [1115, 605, 54], [1030, 520, 84], [960, 390, 108], [930, 245, 124], [925, 100, 128], [905, -30, 128],
];

const climbUp = createClimb([CLIMB, PASS], { x: 1300, y: 890 }, 800);
const SHEET = { x: 640, width: 2240, height: 1240 };

export const MOUNTAIN = {
  id: "mountain",
  ...cutWorld(
    { x: 640, y: 0, width: 2240, height: 2000 },
    { sights: LOWLAND_SIGHTS, maps: [{ ...SHEET, y: 0 }, { ...SHEET, y: 760 }] },
  ),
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
    PASS,
    SLOPE,
    RIGHT_BANK,
    BRIDGE_WALK,
  ),
  climb: (spot) => Math.max(climbUp(spot), climbSlope(spot)),
  river: RIVER,
  heroStart: { x: 1800, y: 620 },
  items: ITEMS,
  jobs: [
    ...FLOCK,
    ...TO_BUILD,
    ...CHEESE_PLACE,
    ...WOOD,
    ...BOULDERS.map((boulder) => ({ ...boulder, action: "დაამტვრიე ლოდი" })),
    ...MENDING,
  ],
  chores: ["herding", "site", "pass", "lowbridge-mended"],
  extras: ["lowtower", "tower"],
  doors: [],
  stoneSpots: STONE_SPOTS.map(([x, y]) => ({ x, y })),
};

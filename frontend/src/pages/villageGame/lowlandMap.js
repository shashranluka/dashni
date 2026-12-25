// ბარი: ქედსა და მდინარეს შორის. ხიდი ჩატეხილია და მას გოგო მთიდან ჩამოსულ ბიჭთან ერთად აკეთებს,
// როცა მთაში ვთამაშობთ. გაღმა მგელსაც ბიჭი აწერს სახელს.
import { DOG, HORSE } from "./animals";
import { createArea, createClimb } from "./area";
import { BROKEN_BRIDGE, LONG_BRIDGE } from "./bridgeParts";
import { AVALANCHE, BOULDERS, cutWorld, TREE_BODY } from "./worldMap";

const HUT = { x: 360, y: 1180 };
const BARN = { x: 610, y: 920 };
const DAIRY = { x: 890, y: 920 };
// მდინარის მარჯვენა ნაპირზე: ხიდი, მგელი და ხეები, რომლებსაც ბიჭი ხიდისთვის ჭრის.
export const LOWLAND_BRIDGE = { x: 1630, y: 1687 };
export const WOLF = { x: 1960, y: 1790, body: { width: 88, height: 22 } };
export const LOWLAND_TIMBER = [{ x: 1850, y: 1880 }, { x: 2100, y: 1860, falls: -1 }];

const ITEMS = [
  { id: "cauldron", word: "ჰერწ", translation: "ქვაბი", x: 510, y: 1085, body: { width: 70, height: 24 } },
  { id: "fire", word: "წე", translation: "ცეცხლი", x: 850, y: 1095, body: { width: 80, height: 26 } },
  { id: "bird", word: "ჰ̧აწუკ", translation: "ჩიტი", x: 1260, y: 1360, body: { width: 74, height: 26 } },
  { ...HORSE, x: 1020, y: 1330 },
  { ...DOG, x: 190, y: 1380 },
  {
    id: "cow",
    word: "ჲეთთ",
    translation: "ძროხა",
    reward: "ახლა გომურში შერეკე: უკნიდან მიუახლოვდი და წინ წავა. გომურსაც სახელი უნდა ეწეროს.",
    action: "მოწველე",
    x: 1290,
    y: 1590,
    body: { width: 116, height: 26 },
  },
  // isOpen: წინა მხარე ღიაა და შიგნით მდგომი ძროხა ჩანს.
  {
    id: "barn",
    word: "ბაშტ",
    translation: "გომური",
    reward: "ახლა ძროხა აქ შერეკე: მასაც სახელი უნდა ეწეროს. უკნიდან მიუახლოვდი და წინ წავა.",
    isOpen: true,
    ...BARN,
    body: { width: 300, height: 50 },
  },
  // isHidden: ყოველ თამაშში სხვა ადგილასაა და რუკაზე არ ჩანს, მოთამაშემ თვითონ უნდა იპოვოს.
  {
    id: "barrel",
    word: "დურკ",
    translation: "კასრი",
    reward: "აიღე და გომურში, ძროხასთან მიიტანე. როცა მოწველი, სახელი რძესაც დასჭირდება.",
    action: "აიღე კასრი",
    isHidden: true,
    body: { width: 24, height: 10 },
  },
  // isRemembered: შეკეთებული ბრაუზერს ახსოვს და შემდეგ თამაშებშიც მთელია.
  {
    ...BROKEN_BRIDGE,
    ...LONG_BRIDGE,
    reward: "თუ ხიდი ჩატეხილია, მარტო ვერ შეაკეთებ. მთაში ითამაშე და ბიჭი უღელტეხილით აქ ჩამოიყვანე.",
    isRemembered: true,
    ...LOWLAND_BRIDGE,
  },
  // stoneFits: სად შეიძლება იდოს ამ სიტყვის ქვა. სახლთან ახლოს: სანამ მას სახელი არ
  // აწერია, შიგნით ვერ შევალთ.
  {
    id: "hut",
    word: "წა",
    translation: "სახლი",
    reward: "კარი გაიღო: ახლა შიგნით შესვლა შეგიძლია.",
    ...HUT,
    body: { width: 156, height: 50 },
    stoneFits: ({ x, y }) => Math.hypot(x - HUT.x, y - HUT.y) < 250,
  },
  {
    id: "appletree",
    word: "ხენ",
    translation: "ხე",
    reward: "ხიდან ვაშლი ჩამოვარდა. სახელი მასაც სჭირდება.",
    x: 700,
    y: 1610,
    body: { width: 36, height: 16 },
  },
  // requires: რა უნდა მოხდეს, სანამ ეს გამოჩნდება: რომელ საგანს დაეწეროს სახელი ან რომელი
  // საქმე დასრულდეს: milking, ძროხის მოწველა, ან churning, რძის დღვება.
  // fall: საიდან ვარდება.
  {
    id: "apple",
    word: "ჴორ",
    translation: "ვაშლი",
    requires: "appletree",
    x: 870,
    y: 1595,
    fall: { x: -115, y: -75 },
    body: { width: 34, height: 14 },
  },
  // ძროხის ქვეშ, სადაც მოწველისას კასრი დგას.
  {
    id: "milk",
    word: "შურ",
    translation: "რძე",
    reward: "აიღე და გომურის გვერდით, ფარდულში მიიტანე: იქ რძისგან ხაჭო და ერბო მზადდება.",
    action: "აიღე რძე",
    requires: "milking",
    x: BARN.x - 30,
    y: BARN.y + 14,
    body: { width: 24, height: 10 },
  },
  {
    id: "curd",
    word: "კალტ",
    translation: "ხაჭო",
    requires: "churning",
    x: DAIRY.x + 2,
    y: DAIRY.y + 32,
    body: { width: 40, height: 14 },
  },
  {
    id: "ghee",
    word: "დათთენ",
    translation: "ერბო",
    requires: "churning",
    x: DAIRY.x + 108,
    y: DAIRY.y + 32,
    body: { width: 36, height: 14 },
  },
];

// საქმეები: ადგილები, სადაც პერსონაჟი რაღაცას აკეთებს, სიტყვა კი არ აწერია. image: ნახატი,
// თუ მას id-ის სახელი არ ჰქვია; extraImages: როგორი ხდება მერე.
const JOBS = [
  { id: "dairy", action: "დადღვიბე რძე", ...DAIRY, body: { width: 200, height: 44 } },
  // უღელტეხილს ბიჭი მთის მხრიდან წმენდს, აქედან ის ჩაკეტილია.
  AVALANCHE,
  ...BOULDERS,
];

// ადგილები, სადაც სიტყვიანი ქვა შეიძლება იდოს: ხე არ ფარავს, ბილიკს არ კეტავს
// და საგნებისგან მოშორებულია, რომ მასთან მდგომმა წარწერა ვერ დაინახოს.
const STONE_SPOTS = [
  [370, 1000], [180, 1100], [990, 1120], [1210, 1190], [700, 1190], [580, 1230], [250, 1280], [470, 1350], [660, 1360],
  [1390, 1370], [370, 1400], [570, 1410], [1080, 1410], [850, 1450], [1170, 1480], [300, 1500], [440, 1500], [930, 1510],
  [1090, 1590], [410, 1650], [680, 1720], [810, 1740], [1365, 1745], [1280, 1790], [940, 1200], [840, 1230], [120, 1290],
  [530, 1790], [960, 1810], [1090, 1820], [660, 1820], [760, 1400], [1320, 1470],
  [810, 1830],
];

// გზა ფერდობზე, უღელტეხილის ლოდებამდე.
export const SLOPE = [
  [1850, 1582], [1866, 1540], [1872, 1487], [1859, 1434], [1836, 1385], [1811, 1339], [1770, 1275], [1723, 1214], [1676, 1155],
  [1626, 1096], [1566, 1037], [1518, 994], [1462, 1056], [1508, 1098], [1564, 1154], [1611, 1208], [1657, 1266],
  [1702, 1323], [1739, 1381], [1761, 1422], [1780, 1463], [1788, 1493],
];
export const climbSlope = createClimb([SLOPE], { x: 1490, y: 1025 }, 560);

// ხიდი ორივე ნაპირს ფარავს.
export const BRIDGE_WALK = [[1448, 1552], [1812, 1552], [1812, 1640], [1448, 1640]];
export const RIGHT_BANK = [
  [1752, 1445], [1860, 1470], [2020, 1590], [2140, 1700], [2200, 1810], [2190, 1925],
  [1694, 1925], [1709, 1860], [1766, 1730], [1796, 1580],
];

// რაც მდინარის გაღმიდან, ხიდთან ჩამოსული ბიჭისთვისაც ჩანს.
const SEEN_FROM_BANK = ["barn", "dairy", "fire", "appletree"];
export const LOWLAND_SIGHTS = [...ITEMS, ...JOBS]
  .filter(({ id }) => SEEN_FROM_BANK.includes(id))
  .map(({ id, x, y, body, isOpen }) => ({ image: id, x, y, body, isOpen }));

export const LOWLAND = {
  id: "lowland",
  ...cutWorld(
    { x: 0, y: 620, width: 2320, height: 1380 },
    {
      sights: [
        { image: "wolf", ...WOLF },
        ...LOWLAND_TIMBER.map(({ x, y }) => ({ image: "tree", x, y, body: TREE_BODY })),
      ],
    },
  ),
  area: createArea(
    [
      // ზემოდან გომურისა და ფარდულის უკანა კედლებამდე: მათ უკან პერსონაჟი არ ჩანდა.
      [70, 1130], [320, 960], [455, 876], [994, 876], [1010, 890], [1090, 985], [1180, 1070],
      // მდინარის ნაპირი
      [1290, 1175], [1370, 1260], [1432, 1365], [1458, 1475], [1464, 1580], [1436, 1700], [1384, 1840], [1354, 1925],
      [620, 1925], [330, 1720], [70, 1420],
    ],
    BRIDGE_WALK,
    RIGHT_BANK,
    SLOPE,
  ),
  climb: climbSlope,
  heroStart: { x: 760, y: 1300 },
  // აქ ხვდება პერსონაჟი სახლიდან გამოსვლისას: კართან ახლოს, მაგრამ არა ზედ მასთან.
  arrival: { x: HUT.x, y: HUT.y + 70 },
  items: ITEMS,
  jobs: JOBS,
  doors: [
    { id: "house-door", to: "house", label: "შედი სახლში", requires: "hut", ...HUT, body: { width: 40, height: 50 } },
  ],
  stoneSpots: STONE_SPOTS.map(([x, y]) => ({ x, y })),
};

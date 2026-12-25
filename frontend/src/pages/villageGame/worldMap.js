// დიდი რუკა: ზემოთ მარჯვნივ მთა, ქვემოთ მარცხნივ ბარი, მათ შორის კი ქედი. ბარიდან მთაში
// გზა ხიდით გადის, ფერდობს ირიბად აუყვება და უღელტეხილზე გადადის. ქედი, მდინარეები და ბილიკები
// თვითონ ground.svg-ზეა დახატული.
//
// x, y ყველგან წერტილია, სადაც საგანი მიწას ეხება. body მის ძირთან არსებული
// მართკუთხედია, რომელშიც პერსონაჟი ვერ გაივლის.

export const TREE_BODY = { width: 26, height: 14 };
const THORN_BODY = { width: 80, height: 18 };

// AROUND სავალი ადგილების გარშემოა, სადაც პერსონაჟი ისედაც ვერ მივა, INSIDE კი შიგნით.
//
// ნაძვები მთაშია და ბარში მხოლოდ მდინარის მარჯვენა ნაპირზე. რომლებიც იჭრება, მხარეების რუკებშია.
const SPRUCES_AROUND = [
  [780, 70], [690, 90], [1180, 120], [2350, 140], [1090, 170], [2460, 190], [2590, 240], [660, 260], [2720, 280],
  [680, 340], [2700, 380], [2730, 450], [2730, 570], [2730, 650], [2740, 730], [2780, 800], [2680, 880], [1880, 990],
  [2540, 990], [2640, 990], [1980, 1010], [2070, 1040], [2440, 1070], [2540, 1080], [2000, 1090], [2140, 1130],
  [2280, 1130], [2370, 1170],
  [2270, 1740], [2240, 1830], [2310, 1880], [2300, 1970], [2200, 1980], [1700, 1990], [1850, 1990],
  [2100, 2000],
];
const SPRUCES_INSIDE = [
  [1320, 160],
  [1760, 1870],
];

// ფოთლოვანი ხეები ბარში.
const LEAFY = ["oak", "beech"];
const LEAFY_AROUND = [
  [640, 630], [740, 670], [550, 750], [650, 750], [770, 760], [440, 800], [340, 810], [260, 910], [160, 930], [80, 980],
  [220, 980], [60, 1060], [30, 1140], [20, 1380], [90, 1520], [70, 1600], [180, 1600], [170, 1700], [260, 1720],
  [290, 1840], [380, 1850], [430, 1930], [1250, 1960], [510, 1970], [910, 1970], [680, 1980], [1150, 1980], [1050, 1990],
  [1340, 1990], [820, 2000],
];
const LEAFY_INSIDE = [[160, 1250], [1180, 1870], [550, 1710], [1350, 1310], [1130, 1150]];

// ძეძვი სოფლის განაპირას, მდინარისგან შორს.
const THORNS_AROUND = [
  [890, 800], [730, 810], [510, 820], [1010, 860], [415, 880], [340, 930], [190, 1050], [40, 1220], [40, 1300],
  [40, 1460], [230, 1650], [340, 1770], [500, 1870], [750, 1970],
];
const THORNS_INSIDE = [[120, 1180], [260, 1590]];

const plant = (images, spots, body) =>
  spots.map(([x, y], index) => ({ image: images[index % images.length], x, y, body }));

// ღრუბლები კლდის კედლის გასწვრივ, უღელტეხილზე დაბლა: იქიდან ისინი ქვემოთ ჩანს.
// drift: რამდენს მიცურავს გვერდზე.
const CLOUDS = [
  { x: 1130, y: 830, drift: 90 },
  { x: 1150, y: 1050, drift: 70 },
  { x: 1470, y: 1190, drift: 60 },
  { x: 1800, y: 1110, drift: 110 },
];

// რაც უღელტეხილის გზას კეტავს: ზვავი აღმართზე და ლოდები თავში. მთიდან იწმინდება, ბარიდან კი მხოლოდ
// ჩანს. body გზის ნაპირს ზემოთ სცდება, რომ პერსონაჟი კიდესთან არ გაძვრეს.
// cleared: რა რჩება გაწმენდის მერე და სად.
export const AVALANCHE = {
  id: "avalanche",
  x: 1092,
  y: 764,
  body: { width: 60, height: 180 },
  cleared: { image: "avalanchecleared", isFlat: true },
};
export const BOULDERS = [
  { id: "boulder1", x: 1336, y: 976, body: { width: 56, height: 100 }, cleared: { image: "rubble", x: 1348, y: 908 } },
  { id: "boulder2", x: 1396, y: 994, body: { width: 64, height: 120 }, cleared: { image: "rubble", x: 1418, y: 934 } },
  { id: "boulder3", x: 1458, y: 1036, body: { width: 66, height: 146 }, cleared: { image: "rubble", x: 1468, y: 964 } },
];

const SCENERY = [
  ...plant(["tree"], SPRUCES_AROUND),
  ...plant(["tree"], SPRUCES_INSIDE, TREE_BODY),
  ...plant(LEAFY, LEAFY_AROUND),
  ...plant(LEAFY, LEAFY_INSIDE, TREE_BODY),
  ...plant(["thorn"], THORNS_AROUND),
  ...plant(["thorn"], THORNS_INSIDE, THORN_BODY),
  ...CLOUDS.map((cloud) => ({ image: "cloud", ...cloud })),
];

// ამდენით შეიძლება გასცდეს ნახატი წერტილს, რომელზეც დგას.
const PICTURE_REACH = { side: 110, height: 260 };

/**
 * დიდი რუკის ნაჭერი: მიწა და დეკორაციები, რომლებიც view-ში ჩანს.
 *
 * @param {{ x: number, y: number, width: number, height: number }} view
 * @param {object} [options]
 * @param {object[]} [options.sights] - რაც მხოლოდ აქედან დეკორაციაა, სხვა მხარეში კი საგანი
 * @param {object[]} [options.maps] - რუკის ფურცლები, თუ მთელი view ერთზე წვრილად გამოჩნდებოდა
 */
export const cutWorld = (view, { sights = [], maps = [view] } = {}) => ({
  ground: "ground",
  size: { width: 3000, height: 2000 },
  view,
  maps,
  scenery: [...SCENERY, ...sights].filter(
    ({ x, y }) =>
      x > view.x - PICTURE_REACH.side &&
      x < view.x + view.width + PICTURE_REACH.side &&
      y > view.y &&
      y < view.y + view.height + PICTURE_REACH.height,
  ),
});

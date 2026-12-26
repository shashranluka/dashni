// სახლის შიგნით: ოთხი ოთახი თავისი ნივთებით. კედლები თვითონ house.svg-ზეა
// დახატული, აქ მხოლოდ ის მართკუთხედებია, რომლებშიც პერსონაჟი ვერ გაივლის.

const BOX_BODY = { width: 90, height: 28 };
const RACK_BODY = { width: 104, height: 22 };

const ITEMS = [
  // მისაღები ოთახი
  { id: "table", word: "შტოლ", translation: "მაგიდა", x: 120, y: 335, body: { width: 128, height: 34 } },
  { id: "book", word: "ჟაგნ", translation: "წიგნი", x: 490, y: 345, body: BOX_BODY },
  { id: "ladder", word: "ლაპ", translation: "კიბე", x: 520, y: 190, body: { width: 62, height: 40 } },
  // ტანსაცმელი
  { id: "sock", word: "ჩხინდურ", translation: "წინდა", x: 710, y: 220, body: RACK_BODY },
  { id: "trousers", word: "სამუჴლ", translation: "შარვალი", x: 1090, y: 220, body: RACK_BODY },
  { id: "shoe", word: "ბაშმაკ", translation: "ფეხსაცმელი", x: 730, y: 360, body: { width: 100, height: 26 } },
  // სამზარეულო
  { id: "knife", word: "ნეკ", translation: "დანა", x: 110, y: 615, body: BOX_BODY },
  { id: "glass", word: "სტაქან", translation: "ჭიქა", x: 470, y: 615, body: BOX_BODY },
  { id: "spoon", word: "ჺაბიკ", translation: "კოვზი", x: 110, y: 770, body: BOX_BODY },
  { id: "sieve", word: "ცაც", translation: "საცერი", x: 460, y: 770, body: BOX_BODY },
  // საჭმელი
  { id: "cheese", word: "ნაჩხ", translation: "ყველი", x: 730, y: 615, body: BOX_BODY },
  { id: "egg", word: "გაგან", translation: "კვერცხი", x: 1090, y: 615, body: BOX_BODY },
  { id: "khinkali", word: "წიპ", translation: "ხინკალი", x: 910, y: 765, body: BOX_BODY },
];

// კედელზე დაკიდებული ძველი ფარდაგი, რომელსაც გოგო არღვევს (RugWork.js).
const JOBS = [
  { id: "rug", action: "დაარღვიე ფარდაგი", extraImages: ["skeins"], x: 290, y: 152, body: { width: 120, height: 14 } },
];

const WALLS = [
  { x: 600, y: 150, body: { width: 1200, height: 150 } },
  { x: 10, y: 825, body: { width: 20, height: 825 } },
  { x: 1190, y: 825, body: { width: 20, height: 825 } },
  { x: 272, y: 825, body: { width: 545, height: 20 } },
  { x: 928, y: 825, body: { width: 545, height: 20 } },
  // შუა კედელი ორი გასასვლელით
  { x: 120, y: 480, body: { width: 240, height: 84 } },
  { x: 600, y: 480, body: { width: 460, height: 84 } },
  { x: 1080, y: 480, body: { width: 240, height: 84 } },
  // ტიხრები მარცხენა და მარჯვენა ოთახებს შორის
  { x: 600, y: 290, body: { width: 22, height: 140 } },
  { x: 600, y: 622, body: { width: 22, height: 142 } },
];

export const HOUSE = {
  id: "house",
  ground: "house",
  size: { width: 1200, height: 825 },
  view: { x: 0, y: 0, width: 1200, height: 825 },
  heroStart: { x: 600, y: 715 },
  arrival: { x: 600, y: 715 },
  items: ITEMS,
  jobs: JOBS,
  extras: ["unravelling"],
  doors: [
    { id: "house-exit", to: "lowland", label: "გადი გარეთ", x: 600, y: 825, body: { width: 110, height: 20 } },
  ],
  walls: WALLS,
  scenery: [{ image: "hat", x: 1090, y: 360, body: BOX_BODY }],
  signs: [
    { text: "მისაღები ოთახი", x: 120, y: 95 },
    { text: "ტანსაცმელი", x: 895, y: 95 },
    { text: "სამზარეულო", x: 480, y: 442 },
    { text: "საჭმელი", x: 720, y: 442 },
    { text: "გასასვლელი", x: 600, y: 785 },
  ],
};

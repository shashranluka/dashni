import { BOY, GIRL } from "./heroes";
import { HOUSE } from "./houseMap";
import { LOWLAND } from "./lowlandMap";
import { MOUNTAIN } from "./mountainMap";
import { shuffle } from "./shuffle";

// ასო თავის ნიშნებთან ერთად: „ჰ̧“ ორი სიმბოლოა, მაგრამ ერთი ასო.
const splitLetters = (word) => word.match(/\P{M}\p{M}*/gu);

// მხარე, რომელსაც მოთამაშე ირჩევს. places: მისი ადგილები, პირველში იწყება თამაში და
// იქვეა ყველა ქვა. ახალი საგნის დასამატებლად საკმარისია ჩანაწერი ადგილის items-ში და
// villageArt.js-ში იმავე id-ის ნახატი: ქვა თავისით დაემატება.
const createRegion = (region) => {
  const items = region.places.flatMap((place) => place.items);
  const letters = new Set(items.flatMap(({ word }) => splitLetters(word)));
  return {
    ...region,
    items,
    doors: region.places.flatMap((place) => place.doors),
    jobs: region.places.flatMap(({ jobs = [] }) => jobs),
    // რა უნდა დასრულდეს სიტყვების გარდა, რომ თამაში დამთავრდეს.
    chores: region.places.flatMap(({ chores = [] }) => chores),
    // რისი გაკეთებაც ამის გარდა სურვილისამებრ შეიძლება. extrasNote ამას შედეგის ფანჯარაში სთავაზობს.
    extras: region.places.flatMap(({ extras = [] }) => extras),
    // სიტყვის დასაწერი ღილაკები. ყველა საგანთან ერთი და იგივე ნაკრებია, რომ
    // ღილაკებმა სწორი სიტყვა არ გასცეს.
    letters: [...letters].sort((a, b) => a.localeCompare(b, "ka")),
  };
};

export const REGIONS = [
  createRegion({
    id: "lowland",
    name: "ბარი",
    landmark: "hut",
    hero: GIRL,
    places: [LOWLAND, HOUSE],
    extrasNote: "თუ გინდა, დარჩი და სახლში ძველი ფარდაგიც დაარღვიე.",
  }),
  createRegion({
    id: "mountain",
    name: "მთა",
    landmark: "tower",
    hero: BOY,
    places: [MOUNTAIN],
    extrasNote: "თუ გინდა, დარჩი და დანგრეული კოშკებიც აღადგინე.",
  }),
];

/**
 * ყოველი საგნის ქვას შემთხვევით ადგილს ურჩევს. ჯერ მათ, ვისი ქვაც ყველგან ვერ დაიდება.
 * free დარჩენილი ადგილებია.
 */
export const pickStoneSpots = (stoneSpots, items) => {
  const spots = shuffle(stoneSpots);
  const takeSpot = (fits) => spots.splice(spots.findIndex(fits), 1)[0];

  const picky = items.filter(({ stoneFits }) => stoneFits);
  const others = items.filter(({ stoneFits }) => !stoneFits);
  const stones = [...picky, ...others].map(({ id, word, stoneFits = () => true }) => ({ id, word, ...takeSpot(stoneFits) }));
  return { stones, free: spots };
};

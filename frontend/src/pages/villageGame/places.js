import { HOUSE } from "./houseMap";
import { VILLAGE } from "./villageMap";

// თამაშის ადგილები. ახალი საგნის დასამატებლად საკმარისია ჩანაწერი მისი ადგილის
// items-ში და villageArt.js-ში იმავე id-ის ნახატი: ქვა თავისით დაემატება.
export const PLACES = { village: VILLAGE, house: HOUSE };

// აქ იწყება თამაში და აქვეა ყველა ქვა, სახლის სიტყვებისაც.
export const START_PLACE = VILLAGE.id;

export const ITEMS = Object.values(PLACES).flatMap(({ items }) => items);
export const DOORS = Object.values(PLACES).flatMap(({ doors }) => doors);

// ასო თავის ნიშნებთან ერთად: „ჰ̧“ ორი სიმბოლოა, მაგრამ ერთი ასო.
const splitLetters = (word) => word.match(/\P{M}\p{M}*/gu);

// სიტყვის დასაწერი ღილაკები. ყველა საგანთან ერთი და იგივე ნაკრებია, რომ
// ღილაკებმა სწორი სიტყვა არ გასცეს.
export const LETTERS = [...new Set(ITEMS.flatMap(({ word }) => splitLetters(word)))].sort((a, b) => a.localeCompare(b, "ka"));

const shuffle = (list) => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/** ყოველი საგნის ქვას შემთხვევით ადგილს ურჩევს. ჯერ მათ, ვისი ქვაც ყველგან ვერ დაიდება. */
export const pickStoneSpots = () => {
  const spots = shuffle(VILLAGE.stoneSpots);
  const takeSpot = (fits) => spots.splice(spots.findIndex(fits), 1)[0];

  const picky = ITEMS.filter(({ stoneFits }) => stoneFits);
  const others = ITEMS.filter(({ stoneFits }) => !stoneFits);
  return [...picky, ...others].map(({ id, stoneFits = () => true }) => ({ id, ...takeSpot(stoneFits) }));
};

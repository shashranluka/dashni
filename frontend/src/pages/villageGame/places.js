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

const HUT = VILLAGE.items.find(({ id }) => id === "hut");
const NEAR_HUT = 250;

/**
 * ყოველი საგნის ქვას შემთხვევით ადგილს ურჩევს. სახლის ქვა ყოველთვის სახლთან
 * ახლოსაა: სანამ მას სახელი არ აწერია, შიგნით ვერ შევალთ.
 */
export const pickStoneSpots = () => {
  const spots = shuffle(VILLAGE.stoneSpots);
  const hutIndex = ITEMS.indexOf(HUT);
  const nearIndex = spots.findIndex(({ x, y }) => Math.hypot(x - HUT.x, y - HUT.y) < NEAR_HUT);
  [spots[hutIndex], spots[nearIndex]] = [spots[nearIndex], spots[hutIndex]];
  return ITEMS.map(({ id }, index) => ({ id, ...spots[index] }));
};

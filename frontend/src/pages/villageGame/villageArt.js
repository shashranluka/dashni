// თამაშის ნახატები. ჯერჯერობით დროებითია და ნამდვილით ჩანაცვლდება.
//
// ?raw ფაილს ტექსტად კითხულობს, ამიტომ SVG თამაშის კოდთან ერთად ჩამოიტვირთება
// და ცალკე მოთხოვნა არ სჭირდება. SVG-ში მხოლოდ ლათინური სიმბოლოები უნდა ეწეროს,
// თორემ btoa შეცდომას მოგვცემს.
import apple from "../../assets/village-game/apple.svg?raw";
import appletree from "../../assets/village-game/appletree.svg?raw";
import barrel from "../../assets/village-game/barrel.svg?raw";
import bear from "../../assets/village-game/bear.svg?raw";
import bird from "../../assets/village-game/bird.svg?raw";
import book from "../../assets/village-game/book.svg?raw";
import boy from "../../assets/village-game/boy.svg?raw";
import bridge from "../../assets/village-game/bridge.svg?raw";
import brokenbridge from "../../assets/village-game/brokenbridge.svg?raw";
import cauldron from "../../assets/village-game/cauldron.svg?raw";
import cheese from "../../assets/village-game/cheese.svg?raw";
import cow from "../../assets/village-game/cow.svg?raw";
import dog from "../../assets/village-game/dog.svg?raw";
import egg from "../../assets/village-game/egg.svg?raw";
import fire from "../../assets/village-game/fire.svg?raw";
import girl from "../../assets/village-game/girl.svg?raw";
import glass from "../../assets/village-game/glass.svg?raw";
import goat from "../../assets/village-game/goat.svg?raw";
import ground from "../../assets/village-game/ground.svg?raw";
import hat from "../../assets/village-game/hat.svg?raw";
import horse from "../../assets/village-game/horse.svg?raw";
import house from "../../assets/village-game/house.svg?raw";
import hut from "../../assets/village-game/hut.svg?raw";
import khinkali from "../../assets/village-game/khinkali.svg?raw";
import knife from "../../assets/village-game/knife.svg?raw";
import ladder from "../../assets/village-game/ladder.svg?raw";
import milk from "../../assets/village-game/milk.svg?raw";
import mountain from "../../assets/village-game/mountain.svg?raw";
import ridge from "../../assets/village-game/ridge.svg?raw";
import rock from "../../assets/village-game/rock.svg?raw";
import rockfall from "../../assets/village-game/rockfall.svg?raw";
import sheep from "../../assets/village-game/sheep.svg?raw";
import shoe from "../../assets/village-game/shoe.svg?raw";
import sieve from "../../assets/village-game/sieve.svg?raw";
import snow from "../../assets/village-game/snow.svg?raw";
import sock from "../../assets/village-game/sock.svg?raw";
import spoon from "../../assets/village-game/spoon.svg?raw";
import stone from "../../assets/village-game/stone.svg?raw";
import table from "../../assets/village-game/table.svg?raw";
import tower from "../../assets/village-game/tower.svg?raw";
import tree from "../../assets/village-game/tree.svg?raw";
import trousers from "../../assets/village-game/trousers.svg?raw";
import wolf from "../../assets/village-game/wolf.svg?raw";
import { SHEETS } from "./sheets";

const toDataUrl = (svg) => `data:image/svg+xml;base64,${btoa(svg)}`;

const cropped = (svg, { x, y, width, height }) =>
  toDataUrl(
    svg.replace(/width="\d+" height="\d+" viewBox="[^"]+"/, `width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"`),
  );

// კადრების ბადიდან მხოლოდ პირველს აჩვენებს: რუკისა და წაწერის ფანჯრისთვის.
const firstFrame = (name, svg) => {
  const { width, height } = SHEETS[name];
  return cropped(svg, { x: 0, y: 0, width, height });
};

const GROUNDS = { ground, house };

/** მიწის ნაჭერი. მთელი დიდი რუკა ძველი ტელეფონის მეხსიერებაში ვერ ეტევა. */
export const groundPart = ({ ground: name, view }) => cropped(GROUNDS[name], view);

// საგნები და დეკორაციები. მოძრავებიდან აქ მხოლოდ პირველი კადრია.
export const ART = {
  apple: toDataUrl(apple),
  appletree: toDataUrl(appletree),
  barrel: toDataUrl(barrel),
  bear: firstFrame("bear", bear),
  bird: firstFrame("bird", bird),
  book: toDataUrl(book),
  bridge: toDataUrl(bridge),
  brokenbridge: toDataUrl(brokenbridge),
  cauldron: toDataUrl(cauldron),
  cheese: toDataUrl(cheese),
  cow: firstFrame("cow", cow),
  dog: firstFrame("dog", dog),
  egg: toDataUrl(egg),
  fire: toDataUrl(fire),
  glass: toDataUrl(glass),
  goat: firstFrame("goat", goat),
  hat: toDataUrl(hat),
  horse: firstFrame("horse", horse),
  hut: toDataUrl(hut),
  khinkali: toDataUrl(khinkali),
  knife: toDataUrl(knife),
  ladder: toDataUrl(ladder),
  milk: toDataUrl(milk),
  mountain: toDataUrl(mountain),
  ridge: toDataUrl(ridge),
  rock: toDataUrl(rock),
  rockfall: toDataUrl(rockfall),
  sheep: firstFrame("sheep", sheep),
  shoe: toDataUrl(shoe),
  sieve: toDataUrl(sieve),
  snow: toDataUrl(snow),
  sock: toDataUrl(sock),
  spoon: toDataUrl(spoon),
  stone: toDataUrl(stone),
  table: toDataUrl(table),
  tower: toDataUrl(tower),
  tree: toDataUrl(tree),
  trousers: toDataUrl(trousers),
  wolf: firstFrame("wolf", wolf),
};

// კადრების მთლიანი ბადეები თამაშისთვის.
export const SHEET_ART = {
  bear: toDataUrl(bear),
  bird: toDataUrl(bird),
  boy: toDataUrl(boy),
  cow: toDataUrl(cow),
  dog: toDataUrl(dog),
  girl: toDataUrl(girl),
  goat: toDataUrl(goat),
  horse: toDataUrl(horse),
  sheep: toDataUrl(sheep),
  wolf: toDataUrl(wolf),
};

// პერსონაჟებისა და დამხმარეების სახეები ღილაკებისთვის.
const FACE = { x: 11, y: 4, width: 42, height: 42 };
export const FACES = {
  girl: cropped(girl, FACE),
  boy: cropped(boy, FACE),
  horse: cropped(horse, { x: 100, y: 0, width: 66, height: 66 }),
  dog: cropped(dog, { x: 54, y: 6, width: 56, height: 56 }),
};

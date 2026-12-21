// თამაშის ნახატები. ჯერჯერობით დროებითია და ნამდვილით ჩანაცვლდება.
//
// ?raw ფაილს ტექსტად კითხულობს, ამიტომ SVG თამაშის კოდთან ერთად ჩამოიტვირთება
// და ცალკე მოთხოვნა არ სჭირდება. SVG-ში მხოლოდ ლათინური სიმბოლოები უნდა ეწეროს,
// თორემ btoa შეცდომას მოგვცემს.
import apple from "../../assets/village-game/apple.svg?raw";
import appletree from "../../assets/village-game/appletree.svg?raw";
import bear from "../../assets/village-game/bear.svg?raw";
import bird from "../../assets/village-game/bird.svg?raw";
import book from "../../assets/village-game/book.svg?raw";
import boy from "../../assets/village-game/boy.svg?raw";
import bridge from "../../assets/village-game/bridge.svg?raw";
import brokenbridge from "../../assets/village-game/brokenbridge.svg?raw";
import cauldron from "../../assets/village-game/cauldron.svg?raw";
import cheese from "../../assets/village-game/cheese.svg?raw";
import dog from "../../assets/village-game/dog.svg?raw";
import egg from "../../assets/village-game/egg.svg?raw";
import fire from "../../assets/village-game/fire.svg?raw";
import fireplace from "../../assets/village-game/fireplace.svg?raw";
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
import rabbit from "../../assets/village-game/rabbit.svg?raw";
import sheep from "../../assets/village-game/sheep.svg?raw";
import shoe from "../../assets/village-game/shoe.svg?raw";
import sieve from "../../assets/village-game/sieve.svg?raw";
import sock from "../../assets/village-game/sock.svg?raw";
import spoon from "../../assets/village-game/spoon.svg?raw";
import stone from "../../assets/village-game/stone.svg?raw";
import strawberry from "../../assets/village-game/strawberry.svg?raw";
import table from "../../assets/village-game/table.svg?raw";
import tower from "../../assets/village-game/tower.svg?raw";
import tree from "../../assets/village-game/tree.svg?raw";
import trousers from "../../assets/village-game/trousers.svg?raw";
import water from "../../assets/village-game/water.svg?raw";
import well from "../../assets/village-game/well.svg?raw";
import { SHEETS } from "./sheets";

const toDataUrl = (svg) => `data:image/svg+xml;base64,${btoa(svg)}`;

const cropped = (svg, { x, y, width, height }) =>
  toDataUrl(
    svg.replace(/width="\d+" height="\d+" viewBox="[^"]+"/, `width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"`),
  );

// კადრების ბადიდან მხოლოდ პირველს აჩვენებს: პატარა რუკისა და წაწერის ფანჯრისთვის.
const firstFrame = (name, svg) => {
  const { width, height } = SHEETS[name];
  return cropped(svg, { x: 0, y: 0, width, height });
};

export const ART = {
  apple: toDataUrl(apple),
  appletree: toDataUrl(appletree),
  bear: firstFrame("bear", bear),
  bird: firstFrame("bird", bird),
  book: toDataUrl(book),
  bridge: toDataUrl(bridge),
  brokenbridge: toDataUrl(brokenbridge),
  cauldron: toDataUrl(cauldron),
  cheese: toDataUrl(cheese),
  dog: firstFrame("dog", dog),
  egg: toDataUrl(egg),
  fire: toDataUrl(fire),
  fireplace: toDataUrl(fireplace),
  glass: toDataUrl(glass),
  goat: firstFrame("goat", goat),
  ground: toDataUrl(ground),
  hat: toDataUrl(hat),
  horse: firstFrame("horse", horse),
  house: toDataUrl(house),
  hut: toDataUrl(hut),
  khinkali: toDataUrl(khinkali),
  knife: toDataUrl(knife),
  ladder: toDataUrl(ladder),
  rabbit: firstFrame("rabbit", rabbit),
  sheep: firstFrame("sheep", sheep),
  shoe: toDataUrl(shoe),
  sieve: toDataUrl(sieve),
  sock: toDataUrl(sock),
  spoon: toDataUrl(spoon),
  stone: toDataUrl(stone),
  strawberry: toDataUrl(strawberry),
  table: toDataUrl(table),
  tower: toDataUrl(tower),
  tree: toDataUrl(tree),
  trousers: toDataUrl(trousers),
  water: toDataUrl(water),
  well: toDataUrl(well),
};

// კადრების მთლიანი ბადეები თამაშისთვის.
export const SHEET_ART = {
  bear: toDataUrl(bear),
  bird: toDataUrl(bird),
  boy: toDataUrl(boy),
  dog: toDataUrl(dog),
  girl: toDataUrl(girl),
  goat: toDataUrl(goat),
  horse: toDataUrl(horse),
  rabbit: toDataUrl(rabbit),
  sheep: toDataUrl(sheep),
};

// პერსონაჟების სახეები ღილაკებისთვის.
const FACE = { x: 11, y: 4, width: 42, height: 42 };
export const FACES = { girl: cropped(girl, FACE), boy: cropped(boy, FACE) };

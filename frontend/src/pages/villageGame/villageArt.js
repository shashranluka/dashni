// თამაშის ნახატები. ჯერჯერობით დროებითია და ნამდვილით ჩანაცვლდება.
//
// ?raw ფაილს ტექსტად კითხულობს, ამიტომ SVG თამაშის კოდთან ერთად ჩამოიტვირთება
// და ცალკე მოთხოვნა არ სჭირდება. SVG-ში მხოლოდ ლათინური სიმბოლოები უნდა ეწეროს,
// თორემ btoa შეცდომას მოგვცემს.
import apple from "../../assets/village-game/apple.svg?raw";
import appletree from "../../assets/village-game/appletree.svg?raw";
import axe from "../../assets/village-game/axe.svg?raw";
import barn from "../../assets/village-game/barn.svg?raw";
import barrel from "../../assets/village-game/barrel.svg?raw";
import bear from "../../assets/village-game/bear.svg?raw";
import beech from "../../assets/village-game/beech.svg?raw";
import bird from "../../assets/village-game/bird.svg?raw";
import block from "../../assets/village-game/block.svg?raw";
import book from "../../assets/village-game/book.svg?raw";
import boy from "../../assets/village-game/boy.svg?raw";
import bridge from "../../assets/village-game/bridge.svg?raw";
import brokenbridge from "../../assets/village-game/brokenbridge.svg?raw";
import cauldron from "../../assets/village-game/cauldron.svg?raw";
import cheese from "../../assets/village-game/cheese.svg?raw";
import cloud from "../../assets/village-game/cloud.svg?raw";
import cottage from "../../assets/village-game/cottage.svg?raw";
import cow from "../../assets/village-game/cow.svg?raw";
import curd from "../../assets/village-game/curd.svg?raw";
import dairy from "../../assets/village-game/dairy.svg?raw";
import dog from "../../assets/village-game/dog.svg?raw";
import egg from "../../assets/village-game/egg.svg?raw";
import fire from "../../assets/village-game/fire.svg?raw";
import fold from "../../assets/village-game/fold.svg?raw";
import foldclosed from "../../assets/village-game/foldclosed.svg?raw";
import foldopen from "../../assets/village-game/foldopen.svg?raw";
import footing from "../../assets/village-game/footing.svg?raw";
import ghee from "../../assets/village-game/ghee.svg?raw";
import girl from "../../assets/village-game/girl.svg?raw";
import glass from "../../assets/village-game/glass.svg?raw";
import goat from "../../assets/village-game/goat.svg?raw";
import ground from "../../assets/village-game/ground.svg?raw";
import hammer from "../../assets/village-game/hammer.svg?raw";
import hat from "../../assets/village-game/hat.svg?raw";
import horse from "../../assets/village-game/horse.svg?raw";
import house from "../../assets/village-game/house.svg?raw";
import hut from "../../assets/village-game/hut.svg?raw";
import khinkali from "../../assets/village-game/khinkali.svg?raw";
import knife from "../../assets/village-game/knife.svg?raw";
import ladder from "../../assets/village-game/ladder.svg?raw";
import log from "../../assets/village-game/log.svg?raw";
import lowtower from "../../assets/village-game/lowtower.svg?raw";
import lowwalls from "../../assets/village-game/lowwalls.svg?raw";
import lowwhole from "../../assets/village-game/lowwhole.svg?raw";
import milk from "../../assets/village-game/milk.svg?raw";
import mountain from "../../assets/village-game/mountain.svg?raw";
import oak from "../../assets/village-game/oak.svg?raw";
import ridge from "../../assets/village-game/ridge.svg?raw";
import rock from "../../assets/village-game/rock.svg?raw";
import sheep from "../../assets/village-game/sheep.svg?raw";
import shoe from "../../assets/village-game/shoe.svg?raw";
import sieve from "../../assets/village-game/sieve.svg?raw";
import site from "../../assets/village-game/site.svg?raw";
import snow from "../../assets/village-game/snow.svg?raw";
import sock from "../../assets/village-game/sock.svg?raw";
import spoon from "../../assets/village-game/spoon.svg?raw";
import sprucelog from "../../assets/village-game/sprucelog.svg?raw";
import sprucestump from "../../assets/village-game/sprucestump.svg?raw";
import stone from "../../assets/village-game/stone.svg?raw";
import stump from "../../assets/village-game/stump.svg?raw";
import table from "../../assets/village-game/table.svg?raw";
import thorn from "../../assets/village-game/thorn.svg?raw";
import tower from "../../assets/village-game/tower.svg?raw";
import towerwalls from "../../assets/village-game/towerwalls.svg?raw";
import towerwhole from "../../assets/village-game/towerwhole.svg?raw";
import tree from "../../assets/village-game/tree.svg?raw";
import trousers from "../../assets/village-game/trousers.svg?raw";
import walls from "../../assets/village-game/walls.svg?raw";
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
  axe: toDataUrl(axe),
  barn: toDataUrl(barn),
  barrel: toDataUrl(barrel),
  bear: firstFrame("bear", bear),
  beech: toDataUrl(beech),
  bird: firstFrame("bird", bird),
  block: toDataUrl(block),
  book: toDataUrl(book),
  bridge: toDataUrl(bridge),
  brokenbridge: toDataUrl(brokenbridge),
  cauldron: toDataUrl(cauldron),
  cheese: toDataUrl(cheese),
  cloud: toDataUrl(cloud),
  cottage: toDataUrl(cottage),
  cow: firstFrame("cow", cow),
  curd: toDataUrl(curd),
  dairy: toDataUrl(dairy),
  dog: firstFrame("dog", dog),
  egg: toDataUrl(egg),
  fire: toDataUrl(fire),
  fold: toDataUrl(fold),
  foldclosed: toDataUrl(foldclosed),
  foldopen: toDataUrl(foldopen),
  footing: toDataUrl(footing),
  ghee: toDataUrl(ghee),
  glass: toDataUrl(glass),
  goat: firstFrame("goat", goat),
  hammer: toDataUrl(hammer),
  hat: toDataUrl(hat),
  horse: firstFrame("horse", horse),
  hut: toDataUrl(hut),
  khinkali: toDataUrl(khinkali),
  knife: toDataUrl(knife),
  ladder: toDataUrl(ladder),
  log: toDataUrl(log),
  lowtower: toDataUrl(lowtower),
  lowwalls: toDataUrl(lowwalls),
  lowwhole: toDataUrl(lowwhole),
  milk: toDataUrl(milk),
  mountain: toDataUrl(mountain),
  oak: toDataUrl(oak),
  ridge: toDataUrl(ridge),
  rock: toDataUrl(rock),
  sheep: firstFrame("sheep", sheep),
  shoe: toDataUrl(shoe),
  sieve: toDataUrl(sieve),
  site: toDataUrl(site),
  snow: toDataUrl(snow),
  sock: toDataUrl(sock),
  spoon: toDataUrl(spoon),
  sprucelog: toDataUrl(sprucelog),
  sprucestump: toDataUrl(sprucestump),
  stone: toDataUrl(stone),
  stump: toDataUrl(stump),
  table: toDataUrl(table),
  thorn: toDataUrl(thorn),
  tower: toDataUrl(tower),
  towerwalls: toDataUrl(towerwalls),
  towerwhole: toDataUrl(towerwhole),
  tree: toDataUrl(tree),
  trousers: toDataUrl(trousers),
  walls: toDataUrl(walls),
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

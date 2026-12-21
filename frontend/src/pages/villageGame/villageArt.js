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
import bridge from "../../assets/village-game/bridge.svg?raw";
import brokenbridge from "../../assets/village-game/brokenbridge.svg?raw";
import cauldron from "../../assets/village-game/cauldron.svg?raw";
import cheese from "../../assets/village-game/cheese.svg?raw";
import dog from "../../assets/village-game/dog.svg?raw";
import egg from "../../assets/village-game/egg.svg?raw";
import fire from "../../assets/village-game/fire.svg?raw";
import fireplace from "../../assets/village-game/fireplace.svg?raw";
import glass from "../../assets/village-game/glass.svg?raw";
import goat from "../../assets/village-game/goat.svg?raw";
import ground from "../../assets/village-game/ground.svg?raw";
import hat from "../../assets/village-game/hat.svg?raw";
import hero from "../../assets/village-game/hero.svg?raw";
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

const toDataUrl = (svg) => `data:image/svg+xml;base64,${btoa(svg)}`;

export const ART = {
  apple: toDataUrl(apple),
  appletree: toDataUrl(appletree),
  bear: toDataUrl(bear),
  bird: toDataUrl(bird),
  book: toDataUrl(book),
  bridge: toDataUrl(bridge),
  brokenbridge: toDataUrl(brokenbridge),
  cauldron: toDataUrl(cauldron),
  cheese: toDataUrl(cheese),
  dog: toDataUrl(dog),
  egg: toDataUrl(egg),
  fire: toDataUrl(fire),
  fireplace: toDataUrl(fireplace),
  glass: toDataUrl(glass),
  goat: toDataUrl(goat),
  ground: toDataUrl(ground),
  hat: toDataUrl(hat),
  hero: toDataUrl(hero),
  horse: toDataUrl(horse),
  house: toDataUrl(house),
  hut: toDataUrl(hut),
  khinkali: toDataUrl(khinkali),
  knife: toDataUrl(knife),
  ladder: toDataUrl(ladder),
  rabbit: toDataUrl(rabbit),
  sheep: toDataUrl(sheep),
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

// hero.svg კადრების ბადეა: 3 სვეტი (დგას, ნაბიჯი 1, ნაბიჯი 2) და
// 3 მწკრივი (წინიდან, ზურგიდან, გვერდიდან მარჯვნივ).
export const HERO_FRAME = { width: 64, height: 88 };

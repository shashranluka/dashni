import { holdInArms } from "./holdInArms";
import { ART_SCALE } from "./sceneArt";

const CAPACITY = 9;

// ხურჯინი უნაგირზეა გადაკიდებული. ცხენის ყოველი ხედისთვის, ცხენის წერტილიდან: სად არის ზურგზე
// გადებული თასმა და თითო თვალის ზედა კიდე. გვერდიდან მხოლოდ ახლო თვალი ჩანს, მეორე ცხენის
// იქითაა. წინიდან ორივეს ცხენი ფარავს.
const HANGING = {
  "": { strap: { x: -10, y: -74, width: 24 }, spots: [{ x: -10, y: -64 }] },
  "-side-down": { strap: { x: -14, y: -74, width: 24 }, spots: [{ x: -14, y: -63 }] },
  "-side-up": { strap: { x: 2, y: -74, width: 24 }, spots: [{ x: 2, y: -63 }] },
  "-down": { strap: { x: 0, y: -78, width: 58 }, spots: [{ x: -28, y: -68 }, { x: 28, y: -68 }], isBehind: true },
  "-up": { strap: { x: 0, y: -76, width: 54 }, spots: [{ x: -26, y: -66 }, { x: 26, y: -66 }] },
};
const POUCH_SIZE = 0.72;
// ხელში ნაკლებ ადგილს იკავებს, რომ პერსონაჟს სახე არ დაუფაროს.
const FOLDED_SIZE = 0.7;
// ქვები თვალში ყირაზე დგას და ზემოდან მოჩანს: ჯერ წინა რიგი ივსება, მერე უკანა.
const STONE_SIZE = 0.32;
const STONE_PLACES = [
  { x: -7, y: -1, angle: 84 },
  { x: -3.5, y: -2, angle: 92 },
  { x: 0, y: -1, angle: 88 },
  { x: 3.5, y: -2, angle: 94 },
  { x: 7, y: -1, angle: 97 },
  { x: -5, y: -6, angle: 86 },
  { x: -1.5, y: -7, angle: 91 },
  { x: 2, y: -6, angle: 88 },
  { x: 5.5, y: -7, angle: 95 },
];

/**
 * Saddlebag
 * ხურჯინი: პერსონაჟი პოულობს, ცხენს უნაგირზე ჰკიდებს და შიგ ქვებს აწყობს, რომ მშენებლობაზე
 * ბევრი ერთად წაიღოს.
 */
class Saddlebag {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.isCarried = false;
    this.isOnHorse = false;
    this.count = 0;

    this.strap = scene.add.image(0, 0, "strap").setOrigin(0.5, 0);
    this.stones = STONE_PLACES.map(({ angle }) => scene.add.image(0, 0, "block").setScale(STONE_SIZE / ART_SCALE).setAngle(angle));
    this.pouches = [0, 1].map(() => scene.add.image(0, 0, "pouch").setOrigin(0.5, 0).setScale(POUCH_SIZE / ART_SCALE));
    // უკანა რიგის ქვები წინა რიგს რომ არ ფარავდეს, უკუღმა ემატება.
    this.view = scene.add.container(0, 0, [this.strap, ...[...this.stones].reverse(), ...this.pouches]).setVisible(false);
  }

  get canTake() {
    return this.scene.done.has(this.item.id) && !this.isCarried && !this.isOnHorse;
  }

  get room() {
    return this.isOnHorse ? CAPACITY - this.count : 0;
  }

  get isFull() {
    return this.count === CAPACITY;
  }

  take() {
    this.isCarried = true;
    this.item.obstacle.body.enable = false;
    this.item.label.setVisible(false);
    this.item.picture.setScale(FOLDED_SIZE / ART_SCALE);
  }

  hang() {
    this.isCarried = false;
    this.isOnHorse = true;
    this.item.picture.setVisible(false);
    this.view.setVisible(true);
  }

  // კადრის ბოლოს: პერსონაჟი და ცხენი უკვე ახალ ადგილზეა.
  settle() {
    if (this.isCarried) holdInArms(this.scene, this.item);
    if (this.isOnHorse) this.followHorse();
  }

  followHorse() {
    const { pouches, scene, stones, strap } = this;
    const { strap: over, spots, isBehind } = HANGING[scene.horse.spot.turn];
    this.layOnHorse(isBehind);
    strap.setPosition(over.x, over.y).setScale(over.width / strap.width, 1 / ART_SCALE);
    pouches.forEach((pouch, index) => {
      const spot = spots[index];
      pouch.setVisible(Boolean(spot));
      if (spot) pouch.setPosition(spot.x, spot.y);
    });
    // თუ ორივე თვალი ჩანს, ქვები მათ შორის ნაწილდება.
    stones.forEach((stone, index) => {
      const spot = spots[index % spots.length];
      const place = STONE_PLACES[Math.floor(index / spots.length)];
      stone.setVisible(index < this.count).setPosition(spot.x + place.x, spot.y + place.y);
    });
  }

  // ცხენზე მჯდომის ფეხი ხურჯინს ზემოდან ეფარება, ამიტომ მაშინ მხედრისა და ცხენის ნახატებს შორის დევს.
  layOnHorse(isBehind) {
    const { view } = this;
    const { horse } = this.scene;
    const { isRidden, item, bounce } = horse;
    if (!isRidden) {
      if (view.parentContainer) horse.view.remove(view);
      view
        .setPosition(item.x, item.y + bounce)
        .setScale(item.picture.flipX ? -1 : 1, 1)
        .setDepth(item.y + (isBehind ? -0.5 : 0.5));
      return;
    }
    if (!view.parentContainer) horse.view.add(view);
    view.setPosition(0, bounce).setScale(1);
    if (isBehind) horse.view.moveBelow(view, horse.horse);
    else horse.view.moveAbove(view, horse.horse);
  }
}

export default Saddlebag;

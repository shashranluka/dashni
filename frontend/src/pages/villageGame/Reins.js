import { hangRope } from "./hangRope";

const STYLE = { width: 2.5, color: 0x3d2314 };
// ლაგმის წერტილი ცხენის ყოველი ხედისთვის, ცხენის წერტილიდან, მარჯვნივ მიმავალს.
const BITS = {
  "": { x: 58, y: -78 },
  "-side-down": { x: 38, y: -70 },
  "-side-up": { x: 50, y: -88 },
  "-down": { x: 12, y: -58 },
  "-up": { x: 14, y: -88 },
};
// ჩვეულებრივი ზომის პერსონაჟის ხელი.
const HAND = { x: 13, y: -24 };
const SAG = 7;

/**
 * Reins
 * აღვირი: ფეხით მიმავალ პერსონაჟს ცხენი უკან მიჰყავს.
 */
class Reins {
  constructor(scene, horse) {
    this.scene = scene;
    this.horse = horse;
    this.line = scene.add.graphics();
  }

  // კადრის ბოლოს: პერსონაჟი და ცხენი უკვე ახალ ადგილზეა.
  settle() {
    const { horse, line } = this;
    const { hero } = this.scene;
    const { isLed, item } = horse.helper;
    line.setVisible(isLed);
    if (!isLed) return;
    const { x, y } = BITS[horse.spot.turn];
    const bit = { x: item.x + (item.picture.flipX ? -x : x), y: item.y + y };
    const hand = { x: hero.x + Math.sign(item.x - hero.x) * HAND.x * hero.size, y: hero.y + HAND.y * hero.size };
    hangRope(line, STYLE, hand, bit, SAG).setDepth(Math.max(hero.y, item.y) + 0.6);
  }
}

export default Reins;

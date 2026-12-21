import { ART_SCALE, BASELINE, HERO_FRAMES } from "./sceneArt";

// სად ზის პერსონაჟი ცხენის ფეხების წერტილიდან.
const SEAT = { x: -8, y: -56 };
const SIDE_FRAME = 6;

/**
 * HorseRide
 * ცხენზე ჯდომა. ნამდვილი პერსონაჟი უჩინარდება, მის ადგილას კი მხედრის
 * ნახატი ჩანს. სიარული და შეჯახებები უცვლელად პერსონაჟისაა.
 */
class HorseRide {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.isRiding = false;

    const rider = scene.add.image(SEAT.x, SEAT.y, HERO_FRAMES, SIDE_FRAME);
    const horse = scene.add.image(0, 0, item.id);
    [rider, horse].forEach((picture) => picture.setOrigin(0.5, BASELINE).setScale(1 / ART_SCALE));
    this.view = scene.add.container(0, 0, [rider, horse]).setVisible(false);
  }

  mount() {
    const { scene, item } = this;
    item.obstacle.body.enable = false;
    scene.placeHero(item);
    this.show(true);
    this.update(0);
    scene.callbacks.onItemMove(item.id, null);
  }

  /** @param {{ x: number, y: number }} spot - სად დარჩეს ცხენი */
  dismount(spot) {
    const { scene, item } = this;
    this.show(false);
    // ცხენი ცოტა უკან დგას, რომ ჩამომხტარი პერსონაჟი მის წინ გამოჩნდეს.
    scene.moveItem(item, { x: spot.x, y: spot.y - 2 });
    item.picture.setFlipX(this.view.scaleX < 0);
    scene.callbacks.onItemMove(item.id, { x: item.x, y: item.y });
  }

  show(isRiding) {
    this.isRiding = isRiding;
    this.view.setVisible(isRiding);
    this.scene.hero.setVisible(!isRiding);
    this.item.picture.setVisible(!isRiding);
    this.item.label.setVisible(!isRiding);
  }

  update(time) {
    if (!this.isRiding) return;

    const { x, y, body } = this.scene.hero;
    const isMoving = body.velocity.lengthSq() > 0;
    this.view.setPosition(x, y).setDepth(y).setAngle(isMoving ? Math.sin(time / 70) * 2.5 : 0);
    if (body.velocity.x !== 0) this.view.setScale(Math.sign(body.velocity.x), 1);
  }

  reset() {
    this.show(false);
    this.view.setScale(1);
    this.item.picture.setFlipX(false);
  }
}

export default HorseRide;

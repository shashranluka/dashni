import { ART_SCALE, BASELINE } from "./sceneArt";
import { framesOf, riderFrame, SHEETS, turnTo } from "./sheets";

// სად ზის პერსონაჟი ცხენის ფეხების წერტილიდან და ჭენებისას რამდენად იხრება.
const SIDE_SEAT = { x: -8, y: -56, lean: 4 };
const FRONT_SEAT = { x: 0, y: -60, lean: 0 };
// ზურგიდან მხედარი ცხენის თავს ფარავს, ამიტომ ცხენის წინ იხატება.
const BACK_SEAT = { x: 0, y: -52, lean: 0, isOnTop: true };
const SEATS = { "-down": FRONT_SEAT, "-up": BACK_SEAT };
// წინ დახატულ მხედარს კაბის ქვემოთ ფეხები აღარ უჩანს: ისინი ცხენის გვერდებზეა.
const DRESS_HEIGHT = 72;
// ჭენებისას მხედარი ცხენის ზურგთან ერთად ადის და ჩამოდის.
const BOUNCE = 3;
const RUN_FRAMES = SHEETS.horse.moves.run.length;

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
    this.turn = "";

    this.rider = scene.add.image(0, 0, framesOf("hero"), riderFrame(this.turn));
    this.horse = scene.add.sprite(0, 0, framesOf("horse"), 0);
    [this.rider, this.horse].forEach((picture) => picture.setOrigin(0.5, BASELINE).setScale(1 / ART_SCALE));
    this.view = scene.add.container(0, 0, [this.rider, this.horse]).setVisible(false);
  }

  // მხედარს ცხენის ხედის მიხედვით სვამს.
  seatRider() {
    const { rider, view, turn } = this;
    const seat = SEATS[turn] ?? SIDE_SEAT;
    rider.setFrame(riderFrame(turn)).setPosition(seat.x, seat.y).setAngle(0);
    if (seat.isOnTop) {
      view.bringToTop(rider);
      rider.setCrop(0, 0, rider.width, DRESS_HEIGHT * ART_SCALE);
    } else {
      view.sendToBack(rider);
      rider.setCrop();
    }
    return seat;
  }

  mount() {
    const { scene, item } = this;
    item.obstacle.body.enable = false;
    scene.placeHero(item);
    this.view.setScale(item.picture.flipX ? -1 : 1, 1);
    this.show(true);
    this.update();
    scene.callbacks.onItemMove(item.id, null);
  }

  /** @param {{ x: number, y: number }} spot - სად დარჩეს ცხენი */
  dismount(spot) {
    const { scene, item } = this;
    this.show(false);
    // ცხენი ცოტა უკან დგას, რომ ჩამომხტარი პერსონაჟი მის წინ გამოჩნდეს.
    scene.moveItem(item, { x: spot.x, y: spot.y - 2 });
    item.picture.setFlipX(this.view.scaleX < 0);
    scene.playIdle(item.picture, `horse-idle${this.turn}`);
    scene.callbacks.onItemMove(item.id, { x: item.x, y: item.y });
  }

  show(isRiding) {
    this.isRiding = isRiding;
    this.view.setVisible(isRiding);
    this.scene.hero.setVisible(!isRiding);
    this.item.picture.setVisible(!isRiding);
    this.item.label.setVisible(!isRiding);
  }

  update() {
    if (!this.isRiding) return;

    const { x, y, body } = this.scene.hero;
    this.view.setPosition(x, y).setDepth(y);
    const { x: dx, y: dy } = body.velocity;
    const isRunning = dx !== 0 || dy !== 0;
    if (dx !== 0) this.view.setScale(Math.sign(dx), 1);
    if (isRunning) this.turn = turnTo(dx, dy, this.turn);
    const seat = this.seatRider();

    if (!isRunning) {
      this.scene.playIdle(this.horse, `horse-idle${this.turn}`);
      return;
    }
    this.scene.playStep(this.horse, `horse-run${this.turn}`);
    const phase = ((this.horse.anims.currentFrame.index - 1) / RUN_FRAMES) * Math.PI * 2;
    this.rider.setY(seat.y + Math.sin(phase) * BOUNCE).setAngle(seat.lean + Math.cos(phase) * 3);
  }

  reset() {
    this.show(false);
    this.turn = "";
    this.view.setScale(1);
    this.item.picture.setFlipX(false);
    this.scene.playIdle(this.item.picture, "horse-idle");
  }
}

export default HorseRide;

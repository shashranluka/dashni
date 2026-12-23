import { ART_SCALE, BASELINE } from "./sceneArt";
import { framesOf, LEGS_RAISED, riderFrame, riderLegsFrame, SHEETS, turnTo } from "./sheets";

// სად ზის მხედარი ცხენის ფეხების წერტილიდან და ჭენებისას რამდენად იხრება.
const SEATS = {
  "": { x: -8, y: -56, lean: 4 },
  "-side-down": { x: -8, y: -56, lean: 4 },
  "-side-up": { x: -8, y: -56, lean: 4 },
  "-down": { x: 0, y: -60, lean: 0 },
  // ზურგიდან მხედარი ცხენის თავს ფარავს, ამიტომ ცხენის წინ იხატება.
  "-up": { x: 0, y: -52, lean: 0, isOnTop: true },
};
// ჭენებისას მხედარი ცხენის ზურგთან ერთად ადის და ჩამოდის.
const BOUNCE = 3;
const RUN_FRAMES = SHEETS.horse.moves.run.length;

/**
 * HorseRide
 * ცხენზე ჯდომა. ნამდვილი პერსონაჟი უჩინარდება, მის ადგილას კი ცხენი და მხედრის
 * ნახატი ჩანს. სიარული და შეჯახებები უცვლელად პერსონაჟისაა.
 */
class HorseRide {
  /** @param {Helper} helper - ცხენი, როცა მასზე არავინ ზის */
  constructor(scene, helper) {
    this.scene = scene;
    this.helper = helper;
    this.item = helper.item;
    this.turn = "";

    this.horse = scene.add.sprite(0, 0, framesOf("horse"), 0);
    this.rider = scene.add.image(0, 0, framesOf(scene.hero.id), 0);
    this.legs = scene.add.image(0, 0, framesOf(scene.hero.id), 0);
    const layers = [this.rider, this.horse, this.legs];
    layers.forEach((picture) => picture.setOrigin(0.5, BASELINE).setScale(1 / ART_SCALE));
    // მხედართან ერთი და იგივე წერტილი აქვს, რომ ქანაობისას ერთად იხრებოდნენ.
    this.legs.setOrigin(0.5, BASELINE - LEGS_RAISED / SHEETS[scene.hero.id].height);
    this.view = scene.add.container(0, 0, layers).setVisible(false);
  }

  get isRidden() {
    return this.helper.isRidden;
  }

  mount() {
    const { scene, item, helper } = this;
    helper.stop();
    this.turn = helper.turn;
    this.view.setScale(item.picture.flipX ? -1 : 1, 1);
    this.show(true);
    scene.hero.place(item);
    this.update();
  }

  dismount() {
    this.leaveAt(this.scene.hero);
  }

  /** მხედარი ჩამოდის და ცხენი spot-ზე რჩება. */
  leaveAt({ x, y }) {
    const { scene, item, helper } = this;
    // ცხენი ცოტა უკან დგას, რომ ჩამომხტარი პერსონაჟი მის წინ გამოჩნდეს.
    scene.moveItem(item, { x, y: y - 2 });
    item.picture.setFlipX(this.view.scaleX < 0);
    helper.turn = this.turn;
    helper.stand();
    this.show(false);
  }

  show(isRidden) {
    this.helper.isRidden = isRidden;
    this.view.setVisible(isRidden);
    this.scene.hero.sprite.setVisible(!isRidden);
    this.item.picture.setVisible(!isRidden);
    this.item.label.setVisible(!isRidden);
    this.scene.callbacks.onRide(isRidden);
  }

  update() {
    if (!this.isRidden) return;

    const { horse, view } = this;
    const { x, y, velocity } = this.scene.hero;
    view.setPosition(x, y).setDepth(y);

    const isRunning = velocity.x !== 0 || velocity.y !== 0;
    if (velocity.x !== 0) view.setScale(Math.sign(velocity.x), 1);
    if (isRunning) this.turn = turnTo(velocity.x, velocity.y, this.turn);

    if (!isRunning) {
      this.scene.playIdle(horse, `horse-idle${this.turn}`);
      this.seatRider({ bounce: 0, sway: 0 });
      return;
    }
    this.scene.playStep(horse, `horse-run${this.turn}`);
    const phase = ((horse.anims.currentFrame.index - 1) / RUN_FRAMES) * Math.PI * 2;
    this.seatRider({ bounce: Math.sin(phase) * BOUNCE, sway: SEATS[this.turn].lean + Math.cos(phase) * 3 });
  }

  // მხედარს ცხენის ხედის მიხედვით სვამს.
  seatRider({ bounce, sway }) {
    const { horse, legs, rider, turn, view } = this;
    const { x, y, isOnTop } = SEATS[turn];

    rider.setFrame(riderFrame(turn));
    legs.setFrame(riderLegsFrame(turn));
    [rider, legs].forEach((picture) => picture.setPosition(x, y + bounce).setAngle(sway));
    // ცხენის წინ დახატულ მხედარს მდგომის ფეხები არ უნდა უჩანდეს.
    if (isOnTop) rider.setCrop(0, 0, rider.width, this.scene.hero.description.coatHeight * ART_SCALE);
    else rider.setCrop();
    (isOnTop ? [horse, legs, rider] : [rider, horse, legs]).forEach((picture) => view.bringToTop(picture));
  }
}

export default HorseRide;

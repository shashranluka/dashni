import { ART_SCALE, BASELINE, IS_CALM } from "./sceneArt";
import { framesOf, LEGS_BASELINE, riderFrame, riderLegsFrame, SHEETS, turnTo } from "./sheets";

// სად ზის მხედარი ცხენის ფეხების წერტილიდან და ჭენებისას რამდენად იხრება.
const SEATS = {
  "": { x: -8, y: -56, lean: 4 },
  "-side-down": { x: -8, y: -56, lean: 4 },
  "-side-up": { x: -8, y: -56, lean: 4 },
  "-down": { x: 0, y: -60, lean: 0 },
  // ზურგიდან მხედარი ცხენის თავს ფარავს, ამიტომ ცხენის წინ იხატება.
  "-up": { x: 0, y: -52, lean: 0, isOnTop: true },
};
// ჩვეულებრივი ზომის მხედარი უნაგირს ფეხებიდან ამ სიმაღლეზე ეხება. დიდი მხედარი იმდენით დაბლა
// იხატება, რომ ისიც უნაგირზე იჯდეს.
const HIP = 28;
// ჭენებისას მხედარი ცხენის ზურგთან ერთად ადის და ჩამოდის.
const BOUNCE = 3;
const RUN_FRAMES = SHEETS.horse.moves.run.length;
// ჭენების რომელ ნაწილშია ცხენი: სრული წრე ერთი ნახტომია.
const phaseOf = ({ currentFrame }) => ((currentFrame.index - 1) / RUN_FRAMES) * Math.PI * 2;
// რა მანძილზე უნდა იყოს ცხენი, რომ პერსონაჟმა რამე მიაბას, მოხსნას ან ჩააწყოს.
const REACH = 170;
// რამდენ მილიწამში დგება ტვირთის დასაჭერ ადგილზე.
const HOLD_TIME = 450;
// ტვირთს ნელ-ნელა უშვებს და ნაბიჯსაც ნელა დგამს.
const SLOW_RHYTHM = 0.6;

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
    this.legs.setOrigin(0.5, LEGS_BASELINE);
    this.view = scene.add.container(0, 0, layers).setVisible(false);
  }

  get isRidden() {
    return this.helper.isRidden;
  }

  /** ტვირთი თოკით უჭირავს: ამ დროს მხოლოდ აღვირით მიდის და ზედ ვერავინ დაჯდება. */
  get isHeld() {
    return this.helper.isHeld;
  }

  /** spot-ზე დგება, მდინარისკენ იხედება და ტვირთს იჭერს. */
  hold({ x, y }) {
    const { helper, item, scene } = this;
    helper.stop();
    helper.isHeld = true;
    helper.turn = "";
    item.picture.setFlipX(x < item.x);
    scene.playStep(item.picture, "horse-run");
    const spot = { x: item.x, y: item.y };
    scene.tweens.add({
      targets: spot,
      x,
      y,
      duration: IS_CALM ? 0 : HOLD_TIME,
      onUpdate: () => scene.moveItem(item, spot),
      onComplete: () => {
        scene.moveItem(item, { x, y });
        item.picture.setFlipX(true);
        helper.stand();
      },
    });
  }

  /** ტვირთიანი ცხენი აღვირით ნელ-ნელა მიჰყავს. */
  walkHeld(spot, isMoving) {
    const { helper, item, scene } = this;
    if (!helper.isLed) helper.lead();
    scene.moveItem(item, spot);
    if (isMoving) {
      scene.playStep(item.picture, "horse-run");
      item.picture.anims.timeScale = SLOW_RHYTHM;
    } else helper.stand();
  }

  /** ტვირთი აღარ უჭირავს. პერსონაჟს აღვირი ისევ ხელშია, თუ ცხენი არჩეული დამხმარეა. */
  release() {
    const { helper, scene } = this;
    helper.isHeld = false;
    if (scene.helper !== helper) helper.letGo();
    helper.stand();
  }

  /** სად დგას ცხენი და საით იყურება, სულ ერთია, ზედ ზის ვინმე თუ არა. */
  get spot() {
    const { helper, item, scene, turn } = this;
    const { x, y } = this.isRidden ? scene.hero : item;
    return { x, y, turn: this.isRidden ? turn : helper.turn };
  }

  /** რამდენით არის ახლა ცხენის ზურგი ჩვეულებრივზე დაბლა. */
  get bounce() {
    const { anims } = this.isRidden ? this.horse : this.item.picture;
    return anims.getName().startsWith("horse-run") ? Math.sin(phaseOf(anims)) * BOUNCE : 0;
  }

  isNear({ x, y }) {
    const { spot } = this;
    return Math.hypot(spot.x - x, spot.y - y) < REACH;
  }

  /** მხედრის თავამდე სიმაღლე. */
  get height() {
    return this.rider.displayHeight * BASELINE - this.rider.y;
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
      this.seatRider(0);
      return;
    }
    this.scene.playStep(horse, `horse-run${this.turn}`);
    this.seatRider(SEATS[this.turn].lean + Math.cos(phaseOf(horse.anims)) * 3);
  }

  // მხედარს ცხენის ხედის მიხედვით სვამს.
  seatRider(sway) {
    const { bounce, horse, legs, rider, turn, view } = this;
    const { hero } = this.scene;
    const { x, y, isOnTop } = SEATS[turn];
    const seat = y + HIP * (hero.size - 1);

    rider.setFrame(riderFrame(turn));
    legs.setFrame(riderLegsFrame(turn));
    [rider, legs].forEach((picture) => picture.setPosition(x, seat + bounce).setAngle(sway));
    // ცხენის წინ დახატულ მხედარს მდგომის ფეხები არ უნდა უჩანდეს.
    if (isOnTop) rider.setCrop(0, 0, rider.width, hero.description.coatHeight * hero.size * ART_SCALE);
    else rider.setCrop();
    (isOnTop ? [horse, legs, rider] : [rider, horse, legs]).forEach((picture) => view.bringToTop(picture));
  }
}

export default HorseRide;

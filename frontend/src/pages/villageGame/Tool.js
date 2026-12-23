import { BASELINE, IS_CALM } from "./sceneArt";

// პერსონაჟის წერტილიდან: ზურგზე მოგდებული ხელსაწყო და ხელები, საიდანაც მას იქნევს.
const USUAL_BACK = { x: 15, y: -20 };
const GRIP = { x: 12, y: -24 };
// ტარის ბოლო ნახატში: იქიდან ბრუნავს. ცულიც და უროც ერთნაირადაა დახატული.
const HANDLE = { x: 0.12, y: 0.85 };
const SWING = { from: -45, to: 40, time: 170, repeat: 4 };
const SHAKE_TIME = 60;

/**
 * Tool
 * ცული ან ურო: პერსონაჟი პოულობს, ზურგზე მოგდებული დააქვს და საქმის ადგილას იქნევს.
 */
class Tool {
  constructor(scene, item, back = USUAL_BACK) {
    this.scene = scene;
    this.item = item;
    this.back = back;
    this.isCarried = false;
    // აღარ სჭირდება: სადაც საქმე დაამთავრა, იქ დარჩა.
    this.isDone = false;
    this.isSwinging = false;
  }

  get canTake() {
    const { done, horse } = this.scene;
    return done.has(this.item.id) && !horse.isRidden && !this.isCarried && !this.isDone;
  }

  get isInHand() {
    return this.isCarried && !this.isSwinging && !this.scene.horse.isRidden;
  }

  take() {
    this.isCarried = true;
    this.item.obstacle.body.enable = false;
    this.item.label.setVisible(false);
  }

  /**
   * რამდენჯერმე ურტყამს. დარტყმისას target ირხევა.
   *
   * @param {object} target - რას ურტყამს
   * @param {{ x: number, y: number }} spot - სად დგას ამ დროს პერსონაჟი
   * @param {number} shake - რამდენი გრადუსით ირხევა target
   * @param {() => void} onDone
   */
  swing(target, spot, shake, onDone) {
    const { scene, item } = this;
    const { hero, tweens } = scene;
    const isFlipped = spot.x > target.x;
    const side = isFlipped ? -1 : 1;
    hero.place(spot);
    hero.view = "side";
    hero.sprite.setFlipX(isFlipped);
    if (IS_CALM) {
      onDone();
      return;
    }
    this.isSwinging = true;
    const { from, to, time, repeat } = SWING;
    item.picture
      .setFlipX(isFlipped)
      .setOrigin(isFlipped ? 1 - HANDLE.x : HANDLE.x, HANDLE.y)
      .setPosition(spot.x + side * GRIP.x, spot.y + GRIP.y)
      .setDepth(Math.max(target.y, spot.y) + 5)
      .setAngle(side * from);
    tweens.add({
      targets: item.picture,
      angle: side * to,
      duration: time,
      ease: "Quad.easeIn",
      yoyo: true,
      repeat,
      onComplete: () => {
        this.straighten();
        this.isSwinging = false;
        onDone();
      },
    });
    tweens.add({
      targets: target.picture,
      angle: side * shake,
      duration: SHAKE_TIME,
      delay: time,
      repeatDelay: (time - SHAKE_TIME) * 2,
      yoyo: true,
      repeat,
    });
  }

  straighten() {
    this.item.picture.setAngle(0).setOrigin(0.5, BASELINE);
  }

  /** საქმე დამთავრდა: ხელსაწყო spot-ზე რჩება, thing-ის წინ. */
  leaveAt(spot, thing) {
    const { scene, item } = this;
    this.isCarried = false;
    this.isDone = true;
    scene.moveItem(item, spot);
    item.picture.setFlipX(false).setVisible(true).setDepth(thing.y + 0.5);
    item.label.setVisible(true);
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    if (!this.isCarried || this.isSwinging) return;
    const { back } = this;
    const { hero, horse } = this.scene;
    const isSide = hero.view.includes("side");
    const isBack = hero.view.endsWith("up");
    // გვერდიდან ზურგის მხარესაა, პირდაპირ კი მხარზე უდევს.
    const isLeft = isSide ? !hero.sprite.flipX : isBack;
    this.item.picture
      .setVisible(!horse.isRidden)
      .setPosition(hero.x + (isLeft ? -back.x : back.x), hero.y + back.y)
      .setFlipX(isLeft)
      .setDepth(hero.y + (isBack ? 0.5 : -0.5));
  }
}

export default Tool;

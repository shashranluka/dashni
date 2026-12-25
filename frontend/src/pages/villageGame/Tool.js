import { BASELINE, IS_CALM } from "./sceneArt";

// პერსონაჟის წერტილიდან: ზურგზე მოგდებული ხელსაწყო და ხელები, საიდანაც მას იქნევს.
const USUAL_BACK = { x: 15, y: -20 };
const GRIP = { x: 12, y: -24 };
// ტარის ბოლო ნახატში: იქიდან ბრუნავს. ცულიც და უროც ერთნაირადაა დახატული.
const HANDLE = { x: 0.12, y: 0.85 };
const SWING = { from: -45, to: 40, time: 170 };
const SHAKE_TIME = 60;

/**
 * Tool
 * ცული, ურო ან ნიჩაბი: პერსონაჟი პოულობს, ზურგზე მოგდებული დააქვს და საქმის ადგილას იქნევს.
 *
 * @param {{ back?: { x: number, y: number }, jobs?: number }} options - სად უდევს ზურგზე და რამდენ
 * საქმეს სჭირდება
 */
class Tool {
  constructor(scene, item, { back = USUAL_BACK, jobs = 1 } = {}) {
    this.scene = scene;
    this.item = item;
    this.back = back;
    this.jobs = jobs;
    this.isCarried = false;
    this.isSwinging = false;
  }

  get canTake() {
    const { done, horse } = this.scene;
    return done.has(this.item.id) && !horse.isRidden && !this.isCarried && this.jobs > 0;
  }

  /** ახლა შეუძლია დარტყმა: ფეხით დგას და ხელში სხვა არაფერი უჭირავს. */
  get isInHand() {
    const { hasFreeHands, horse } = this.scene;
    return this.isCarried && !this.isSwinging && !horse.isRidden && hasFreeHands;
  }

  take() {
    this.isCarried = true;
    this.item.obstacle.body.enable = false;
    this.item.label.setVisible(false);
  }

  /**
   * ურტყამს. დარტყმისას target ირხევა.
   *
   * @param {object} target - რას ურტყამს
   * @param {{ x: number, y: number }} spot - სად დგას ამ დროს პერსონაჟი
   * @param {object} force
   * @param {number} force.shake - რამდენი გრადუსით ირხევა target
   * @param {number} force.strikes - რამდენჯერ ურტყამს
   * @param {{ from: number, to: number, time: number }} [force.arc] - მოქნევის კუთხეები და დრო
   * @param {() => void} [force.onStrike] - ყოველ დარტყმაზე
   * @param {() => void} onDone
   */
  swing(target, spot, { shake, strikes, arc = SWING, onStrike }, onDone) {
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
    const { from, to, time } = arc;
    const repeat = strikes - 1;
    item.picture
      .setFlipX(isFlipped)
      .setOrigin(isFlipped ? 1 - HANDLE.x : HANDLE.x, HANDLE.y)
      .setPosition(spot.x + side * GRIP.x * hero.size, spot.y + GRIP.y * hero.size)
      .setDepth(Math.max(target.y, spot.y) + 5)
      .setAngle(side * from);
    tweens.add({
      targets: item.picture,
      angle: side * to,
      duration: time,
      ease: "Quad.easeIn",
      yoyo: true,
      repeat,
      onYoyo: onStrike,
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

  /** ერთი საქმე დამთავრდა. თუ სხვას აღარ სჭირდება, ხელსაწყო spot-ზე რჩება, thing-ის წინ. */
  finishJob(spot, thing) {
    const { scene, item } = this;
    this.jobs -= 1;
    if (this.jobs > 0) return;
    this.isCarried = false;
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
      .setPosition(hero.x + (isLeft ? -back.x : back.x) * hero.size, hero.y + back.y * hero.size)
      .setFlipX(isLeft)
      .setDepth(hero.y + (isBack ? 0.5 : -0.5));
  }
}

export default Tool;

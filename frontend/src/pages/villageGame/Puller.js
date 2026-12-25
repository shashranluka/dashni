import { hangRope } from "./hangRope";
import { IS_CALM } from "./sceneArt";
import { ROPE_STYLE } from "./Tow";

// ცხენის წერტილიდან: სად აბია თოკი.
const HITCH = { x: 30, y: -34 };
// თოკი ჰაერში: რამდენით ადის მაღლა და რა დროში გადაიფრენს მდინარეს.
const FLIGHT = { rise: 120, time: 700 };
// რამდენით ეშვება შუაში მოშვებული თოკი და რამდენით დაჭიმული.
const SAG = { loose: 24, taut: 3 };
// პიქსელი მილიწამში, უკან რომ ბრუნდება.
const RETURN_SPEED = 0.24;
const HORSE_RHYTHM = 0.6;

/**
 * Puller
 * გოგო თავისი ცხენით ბარის ხიდის მარცხენა ნაპირზე: ბიჭის გადაგდებულ თოკს იჭერს და მორს თავისკენ
 * ქაჩავს.
 */
class Puller {
  constructor(scene, { id, x, y, horse }) {
    this.scene = scene;
    this.id = id;
    // აქ დგას გოგო, როცა მდინარესთანაა.
    this.home = { x, y };
    this.horseHome = horse;
    this.girl = scene.addPicture(id, this.home);
    this.horse = scene.addPicture("horse", horse).setFlipX(true);
    this.coil = scene.addPicture("rope", this.home).setVisible(false);
    this.rope = scene.add.graphics();
    // თოკის მეორე ბოლო, სანამ მდინარეს გადაიფრენს; null, როცა ცხენს აბია ან არავის უჭირავს.
    this.flying = null;
    this.isCaught = false;
    this.sag = SAG.loose;
    this.isHome = true;
    this.stand();
  }

  get hitch() {
    return { x: this.horse.x + HITCH.x, y: this.horse.y + HITCH.y };
  }

  /** მორს თოკი აბია, მისი მეორე ბოლო კი გორგლად გვერდით დევს. */
  layCoil({ x, y }) {
    this.coil.setPosition(x, y).setDepth(y).setVisible(true);
  }

  throwFrom({ x, y }, onCaught) {
    const { coil, hitch, scene } = this;
    coil.setVisible(false);
    const move = (part) => {
      this.sag = SAG.loose * part;
      this.flying = {
        x: x + (hitch.x - x) * part,
        y: y + (hitch.y - y) * part - 4 * FLIGHT.rise * part * (1 - part),
      };
    };
    move(0);
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: IS_CALM ? 0 : FLIGHT.time,
      onUpdate: (tween) => move(tween.getValue()),
      onComplete: () => {
        this.flying = null;
        this.isCaught = true;
        this.sag = SAG.loose;
        onCaught();
      },
    });
  }

  /** ცხენი თოკს ჭიმავს და მორს იმდენზე მიჰყვება, რამდენზეც ბიჭი უშვებს. */
  pull(distance, isMoving) {
    const { girl, home, horse, horseHome } = this;
    this.isHome = false;
    this.sag = SAG.taut;
    girl.setX(home.x - distance);
    horse.setX(horseHome.x - distance);
    if (isMoving) this.step(true);
    else this.rest(true);
  }

  /** მორი დაიდო: თოკს ხსნის და მდინარესთან ბრუნდება. */
  release(onHome) {
    this.isCaught = false;
    this.rope.clear();
    const { girl, home, horse, scene } = this;
    const away = home.x - girl.x;
    this.step(false);
    scene.tweens.add({
      targets: [girl, horse],
      x: `+=${away}`,
      duration: IS_CALM ? 0 : away / RETURN_SPEED,
      onComplete: () => {
        this.isHome = true;
        this.stand();
        onHome();
      },
    });
  }

  step(isLeft) {
    const { girl, horse, id, scene } = this;
    [girl, horse].forEach((sprite) => sprite.setFlipX(isLeft));
    scene.playStep(girl, `${id}-walk-side`);
    scene.playStep(horse, "horse-run");
    horse.anims.timeScale = HORSE_RHYTHM;
  }

  rest(isLeft) {
    const { girl, horse, id, scene } = this;
    girl.setFlipX(isLeft);
    horse.setFlipX(true).anims.timeScale = 1;
    scene.playIdle(girl, `${id}-idle-side`);
    scene.playIdle(horse, "horse-idle");
  }

  // გოგო მდინარეს უყურებს, ცხენი კი წასასვლელად დგას.
  stand() {
    this.rest(false);
  }

  /** @param {{ x: number, y: number }} knot - სად აბია თოკი მორს */
  settle(knot) {
    const { flying, isCaught, rope, sag } = this;
    if (!flying && !isCaught) return;
    hangRope(rope, ROPE_STYLE, knot, flying ?? this.hitch, sag).setDepth(this.home.y);
  }
}

export default Puller;

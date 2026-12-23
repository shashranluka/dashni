import Hint from "./Hint";
import { IS_CALM } from "./sceneArt";
import { framesOf } from "./sheets";
import Tool from "./Tool";

// ხის წერტილიდან: სად დგას მჭრელი და სად რჩება ცული ჯირკვში.
const CHOPPER = { x: -38, y: 3 };
const STUCK = { x: 8, y: -20 };
const SHAKE = 1.5;
const FALL = { angle: 84, time: 700 };

const ROPE = 84;
const LOG_HALF = 46;
// მორის შუა მიწიდან ამდენით მაღლაა.
const LOG_RISE = 11;
// რა მანძილზე უნდა იყოს ცხენი, რომ მორი მიაბან ან მოხსნან.
const HORSE_REACH = 170;
// ხიდის წერტილიდან: სად წვება პირველი და მეორე მორი.
const LAID_SPOTS = [{ x: 1, y: -62 }, { x: 1, y: -28 }];
const LAY_TIME = 450;

const HINT_RISE = { timber: 176, log: 62, bridge: 176 };

const gapBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * BridgeWork
 * ხიდის აღდგენა: ცულით ხე იჭრება, ორ მორს კი სათითაოდ ცხენი მიათრევს ხიდამდე. სულ ერთია,
 * პერსონაჟი ზედ ზის თუ გვერდით მიჰყავს.
 */
class BridgeWork {
  constructor(scene) {
    this.scene = scene;
    this.axe = new Tool(scene, scene.find("axe"));
    this.timber = scene.find("timber");
    this.bridge = scene.find("bridge");
    this.logs = ["log1", "log2"].map((id) => scene.find(id));
    this.logs.forEach((log) => log.picture.setOrigin(0.5).setY(log.y - LOG_RISE));
    this.isChopped = false;
    // მორი, რომელიც ახლა ცხენს აბია.
    this.tied = null;
    this.laidCount = 0;
    this.rope = scene.add.graphics();
    this.hint = new Hint(scene);
  }

  get isBusy() {
    return this.axe.isSwinging;
  }

  get isPulling() {
    return Boolean(this.tied);
  }

  get horseSpot() {
    const { hero, horse } = this.scene;
    return horse.isRidden ? hero : horse.item;
  }

  named(id) {
    if (id === "axe" || id === "bridge") this.guide();
  }

  canAct(id) {
    const { done, hero } = this.scene;
    if (id === "bridge") return done.has(id) && this.isPulling && gapBetween(this.horseSpot, hero) < HORSE_REACH;
    if (id === "axe") return this.axe.canTake;
    if (id === "timber") return this.axe.isInHand && !this.isChopped;
    const log = this.logs[this.laidCount];
    return log?.id === id && done.has("felling") && done.has("horse") && !this.isPulling && gapBetween(this.horseSpot, log) < HORSE_REACH;
  }

  act(id) {
    if (id === "axe") this.axe.take();
    else if (id === "timber") this.chop();
    else if (id === "bridge") this.lay();
    else this.tie();
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: ხე მოსაჭრელი, მორი მისაბმელი თუ ხიდზე დასადები.
  guide() {
    const { bridge, hint, logs, scene, timber } = this;
    const over = ({ x, y }, rise) => ({ x, y: y - rise });
    if (this.isPulling) hint.show(over(bridge, HINT_RISE.bridge), logs[0].image, 0.27);
    else if (scene.done.has("felling")) hint.show(over(logs[this.laidCount], HINT_RISE.log), framesOf("horse"), 0.19);
    else if (!this.isChopped) hint.show(over(timber, HINT_RISE.timber), "axe", 0.6);
  }

  chop() {
    const { axe, scene, timber } = this;
    this.isChopped = true;
    this.hint.hide();
    axe.swing(timber, { x: timber.x + CHOPPER.x, y: timber.y + CHOPPER.y }, SHAKE, () => {
      // ხე იქით ეცემა, სადაც მორები დარჩება.
      scene.tweens.add({
        targets: timber.picture,
        angle: FALL.angle,
        duration: IS_CALM ? 0 : FALL.time,
        ease: "Quad.easeIn",
        onComplete: () => this.fell(),
      });
    });
  }

  fell() {
    const { axe, scene, timber } = this;
    [timber.image] = timber.extraImages;
    timber.picture.setTexture(timber.image).setAngle(0);
    axe.leaveAt({ x: timber.x + STUCK.x, y: timber.y + STUCK.y }, timber);
    scene.finish("felling");
    this.guide();
  }

  tie() {
    this.tied = this.logs[this.laidCount];
    this.guide();
  }

  lay() {
    const { bridge, rope, scene, tied } = this;
    const spot = LAID_SPOTS[this.laidCount];
    this.tied = null;
    this.laidCount += 1;
    this.hint.hide();
    rope.clear();
    // რუკაც ამ ადგილს აჩვენებს.
    tied.x = bridge.x + spot.x;
    tied.y = bridge.y + spot.y;
    tied.picture.setDepth(0.5);
    scene.tweens.add({
      targets: tied.picture,
      x: tied.x,
      y: tied.y,
      angle: 0,
      duration: IS_CALM ? 0 : LAY_TIME,
      ease: "Sine.easeInOut",
      onComplete: () => this.finishLaying(),
    });
  }

  finishLaying() {
    if (this.laidCount < this.logs.length) {
      this.guide();
      return;
    }
    this.logs.forEach(({ picture }) => picture.setVisible(false));
    this.scene.repair(this.bridge);
  }

  // კადრის ბოლოს: პერსონაჟი და ცხენი უკვე ახალ ადგილზეა.
  settle() {
    this.axe.settle();
    if (this.isPulling) this.pullLog();
  }

  // მორი თოკის სიგრძეზე მიჰყვება და ყოველთვის ცხენისკენაა მიმართული.
  pullLog() {
    const { rope, tied: log } = this;
    const horse = this.horseSpot;
    const distance = gapBetween(horse, log) || 1;
    const [dx, dy] = [(horse.x - log.x) / distance, (horse.y - log.y) / distance];
    const slack = Math.max(distance - ROPE - LOG_HALF, 0);
    log.x += dx * slack;
    log.y += dy * slack;

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    // თავდაყირა რომ არ ამოტრიალდეს, მარცხნივ მიმავალი ნახატი ნახევარ ბრუნს აკლებს.
    const turned = Math.abs(angle) > 90 ? angle - 180 * Math.sign(angle) : angle;
    log.picture.setPosition(log.x, log.y - LOG_RISE).setAngle(turned).setDepth(log.y);
    rope
      .clear()
      .lineStyle(3, 0x8a6a3c)
      .lineBetween(horse.x - dx * 30, horse.y - 34 - dy * 10, log.x + dx * LOG_HALF, log.y - LOG_RISE + dy * LOG_HALF)
      .setDepth(horse.y + (log.y > horse.y ? 0.5 : -0.5));
  }
}

export default BridgeWork;

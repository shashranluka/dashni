import Phaser from "phaser";
import Hint from "./Hint";
import { BASELINE, IS_CALM } from "./sceneArt";
import Tool from "./Tool";

// ნიჩაბი თოვლში ქვემოთ ეშვება და მერე ზემოთ ისვრის.
const DIG = { shake: 0, strikes: 3, arc: { from: 75, to: -20, time: 210 } };
const SMASH = { shake: 1.2, strikes: 3 };
// ზვავისა და ლოდის წერტილიდან: სად დგას ბიჭი, როცა მუშაობს.
const DIGGER = { x: -56, y: -100 };
const STRIKER = { x: -60, y: -40 };
// სად რჩება ხელსაწყო, როცა საჭირო აღარ არის: ნიჩაბი გზისპირა თოვლში, ურო ბოლო ნამტვრევებთან.
const LEFT_SHOVEL = { x: -40, y: -8 };
const LEFT_HAMMER = { x: 4, y: -20 };
// ნიჩაბი ცულსა და უროს ზურგზე არ უნდა დაემთხვეს.
const SHOVEL_BACK = { x: 9, y: -27 };
// ნასროლი თოვლი: საიდან მიფრინავს (ზვავის წერტილიდან), რამდენი ნაჭერი და რა დროში.
const CLUMPS = { x: -22, y: -84, count: 5, time: 480 };
const ROLL_TIME = 380;
const HINT_GAP = 28;
const LABEL_HEIGHT = 58;

/**
 * RoadClearing
 * გზის გაწმენდა მთაში: ბიჭი ჯერ ზვავს ნიჩბით ხსნის, მერე უღელტეხილზე ლოდებს უროთი ამტვრევს და
 * ნამტვრევებს გზისპირას ყრის. ურო იგივეა, რომლითაც კლდიდან ქვებს იღებს.
 */
class RoadClearing {
  constructor(scene, hammer) {
    this.scene = scene;
    this.hammer = hammer;
    this.shovel = new Tool(scene, scene.find("shovel"), { back: SHOVEL_BACK });
    this.avalanche = scene.find("avalanche");
    // როგორი ხდება ზვავი ყოველი მიდგომის მერე. როცა აღარაფერი რჩება, მომდევნო მიდგომა გზას ხსნის.
    this.stages = [...this.avalanche.extraImages];
    this.boulders = scene.jobs.filter(({ cleared }) => cleared);
    this.hint = new Hint(scene);
  }

  get isBusy() {
    return this.shovel.isSwinging;
  }

  named() {
    this.guide();
  }

  canAct(id) {
    const { boulders, hammer, scene, shovel } = this;
    if (id === "shovel") return shovel.canTake;
    if (id === "avalanche") return scene.done.has(id) && !scene.done.has("clearing") && shovel.isInHand;
    // ლოდები რიგრიგობით იმტვრევა: მომდევნოს წინა უღობავს.
    return hammer.isInHand && boulders[0]?.id === id;
  }

  act(id) {
    if (id === "shovel") this.shovel.take();
    else if (id === "avalanche") this.dig();
    else this.smash(this.boulders.shift());
    this.guide();
  }

  dig() {
    const { avalanche, scene, shovel, stages } = this;
    const spot = { x: avalanche.x + DIGGER.x, y: avalanche.y + DIGGER.y };
    shovel.swing(avalanche, spot, { ...DIG, onStrike: () => this.throwSnow() }, () => {
      if (stages.length > 0) scene.redraw(avalanche, stages.shift());
      else this.openRoad();
    });
  }

  throwSnow() {
    const { avalanche, scene } = this;
    const random = Phaser.Math.Between;
    for (let i = 0; i < CLUMPS.count; i += 1) {
      const clump = scene.add
        .circle(avalanche.x + CLUMPS.x, avalanche.y + CLUMPS.y, random(4, 8), 0xfbfdff)
        .setStrokeStyle(2, 0xb4c5d6)
        .setDepth(avalanche.y + 6);
      scene.tweens.add({
        targets: clump,
        x: clump.x + random(-20, 90),
        y: clump.y - random(50, 110),
        alpha: 0,
        duration: CLUMPS.time,
        ease: "Quad.easeOut",
        onComplete: () => clump.destroy(),
      });
    }
  }

  // თოვლი გზისპირებზე დარჩა და იქ პერსონაჟი გაივლის.
  openRoad() {
    const { avalanche, scene, shovel } = this;
    scene.clearAway(avalanche);
    shovel.finishJob({ x: avalanche.x + LEFT_SHOVEL.x, y: avalanche.y + LEFT_SHOVEL.y }, avalanche);
    scene.finish("clearing");
    this.guide();
  }

  smash(boulder) {
    const spot = { x: boulder.x + STRIKER.x, y: boulder.y + STRIKER.y };
    this.hammer.swing(boulder, spot, SMASH, () => this.sweep(boulder));
  }

  // ლოდი დაიშალა: ნამტვრევები გზისპირას მიგორავს.
  sweep(boulder) {
    const { boulders, hammer, scene } = this;
    const { cleared, picture, x, y } = boulder;
    picture.setAngle(0);
    scene.clearAway(boulder);
    if (!IS_CALM) {
      scene.tweens.add({
        targets: picture,
        x: { from: x, to: cleared.x },
        y: { from: y, to: cleared.y },
        duration: ROLL_TIME,
        ease: "Quad.easeOut",
      });
    }
    if (boulders.length === 0) {
      hammer.finishJob({ x: cleared.x + LEFT_HAMMER.x, y: cleared.y + LEFT_HAMMER.y }, boulder);
      scene.finish("pass");
    }
    this.guide();
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: ნიჩბის აღება, ზვავის გაწმენდა თუ ლოდის დამტვრევა.
  guide() {
    const { avalanche, boulders, hint, scene, shovel } = this;
    const overLabel = ({ x, label }) => ({ x, y: label.y - LABEL_HEIGHT });
    const [boulder] = boulders;
    if (!scene.done.has("avalanche") || !boulder) hint.hide();
    else if (scene.done.has("clearing")) {
      const { x, y, picture } = boulder;
      hint.show({ x, y: y - picture.displayHeight * BASELINE - HINT_GAP }, "hammer", 0.6);
    } else if (shovel.isCarried) hint.show(overLabel(avalanche), "shovel", 0.6);
    else if (shovel.canTake) hint.show(overLabel(shovel.item), "avalanche", 0.16);
    else hint.hide();
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    this.shovel.settle();
  }
}

export default RoadClearing;

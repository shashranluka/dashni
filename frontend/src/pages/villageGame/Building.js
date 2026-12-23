import Hint from "./Hint";
import { holdInArms } from "./holdInArms";
import { BASELINE } from "./sceneArt";
import Tool from "./Tool";

// კლდის წერტილიდან: სად დგას ბიჭი, როცა ურტყამს, და სად ვარდება მომტვრეული ქვა.
const STRIKER = { x: 72, y: -6 };
const FALLEN = { x: 60, y: 22 };
const SHAKE = 0.7;
// აშენებულის წერტილიდან: სად რჩება ურო, როცა საქმე აღარ არის.
const LEFT_HAMMER = { x: 74, y: 6 };
// რამდენ ხანს უყურებს მოთამაშე აშენებულს, სანამ თამაში დასრულდება (მილიწამი).
const ADMIRE_TIME = 1200;
const HINT_GAP = 28;
// ცულს რომ არ დაემთხვეს, თუ ისიც ზურგზე აქვს.
const HAMMER_BACK = { x: 21, y: -13 };

/**
 * Building
 * სახლის აშენება და კოშკების აღდგენა მთაში: ბიჭი უროთი კლდიდან ქვას ამტვრევს და მიაქვს.
 * თითო ქვით აშენებული თითო ეტაპით იზრდება.
 */
class Building {
  constructor(scene) {
    this.scene = scene;
    this.hammer = new Tool(scene, scene.find("hammer"), HAMMER_BACK);
    this.rock = scene.find("rock");
    this.block = scene.find("block");
    this.isBlockCarried = false;
    // რაც ჯერ ასაშენებელია და რომელი ნახატები დარჩა თითოს. ნიშანი პირველზე მიუთითებს.
    this.unbuilt = ["site", "lowtower", "tower"].map((id) => {
      const target = scene.find(id);
      return { target, stages: [...target.extraImages] };
    });
    this.hint = new Hint(scene);
  }

  get isBusy() {
    return this.hammer.isSwinging;
  }

  get isBlockOut() {
    return this.block.picture.visible;
  }

  named(id) {
    if (id === "rock") this.guide();
  }

  canAct(id) {
    const { done, horse } = this.scene;
    if (id === "hammer") return this.hammer.canTake;
    if (id === "rock") return done.has(id) && this.hammer.isInHand && !this.isBlockOut;
    if (id === "block") return done.has(id) && this.isBlockOut && !this.isBlockCarried && !horse.isRidden;
    return this.isBlockCarried && !horse.isRidden && this.unbuilt.some(({ target }) => target.id === id);
  }

  act(id) {
    if (id === "hammer") this.hammer.take();
    else if (id === "rock") this.strike();
    else if (id === "block") this.takeBlock();
    else this.build(this.unbuilt.find(({ target }) => target.id === id));
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: კლდიდან ქვის მომტვრევა თუ მისი ადგილზე მიტანა.
  guide() {
    const { block, hint, rock, scene, unbuilt } = this;
    if (this.isBlockCarried) {
      const { x, y, picture } = unbuilt[0].target;
      hint.show({ x, y: y - picture.displayHeight * BASELINE - HINT_GAP }, "block", 0.6);
    } else if (unbuilt.length > 0 && scene.done.has("rock") && !block.picture.visible) {
      hint.show({ x: rock.x, y: rock.label.y - 58 }, "hammer", 0.6);
    } else hint.hide();
  }

  strike() {
    const { hammer, hint, rock, scene } = this;
    const side = scene.hero.x < rock.x ? -1 : 1;
    hint.hide();
    hammer.swing(rock, { x: rock.x + side * STRIKER.x, y: rock.y + STRIKER.y }, SHAKE, () => this.breakOff(side));
  }

  breakOff(side) {
    const { block, rock, scene } = this;
    scene.moveItem(block, { x: rock.x + side * FALLEN.x, y: rock.y + FALLEN.y });
    if (scene.done.has("quarrying")) {
      block.picture.setVisible(true);
      block.label.setVisible(true);
      return;
    }
    // პირველ ქვას სახელი ჯერ არ აწერია.
    block.marker.setX(block.x);
    scene.finish("quarrying");
  }

  takeBlock() {
    this.isBlockCarried = true;
    this.block.label.setVisible(false);
    this.guide();
  }

  build(work) {
    const { block, hammer, scene } = this;
    const { target, stages } = work;
    this.isBlockCarried = false;
    block.picture.setVisible(false);
    target.image = stages.shift();
    target.picture.setTexture(target.image);
    if (stages.length === 0) {
      this.unbuilt = this.unbuilt.filter((other) => other !== work);
      scene.time.delayedCall(ADMIRE_TIME, () => scene.finish(target.id));
    }
    this.guide();
    if (this.unbuilt.length === 0) hammer.leaveAt({ x: target.x + LEFT_HAMMER.x, y: target.y + LEFT_HAMMER.y }, target);
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    this.hammer.settle();
    if (this.isBlockCarried) holdInArms(this.scene, this.block);
  }
}

export default Building;

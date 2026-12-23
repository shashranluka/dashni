import Hint from "./Hint";
import { holdInArms } from "./holdInArms";
import Tool from "./Tool";

// კლდის წერტილიდან: სად დგას ბიჭი, როცა ურტყამს, და სად ვარდება მომტვრეული ქვა.
const STRIKER = { x: 72, y: -6 };
const FALLEN = { x: 60, y: 22 };
const SHAKE = 0.7;
// სახლის წერტილიდან: სად რჩება ურო, როცა სახლი აშენდება.
const LEFT_HAMMER = { x: 74, y: 6 };
// თითო ქვით სახლი თითო ეტაპით იზრდება.
const STAGES = ["footing", "walls", "cottage"];
// რამდენ ხანს უყურებს მოთამაშე აშენებულ სახლს, სანამ თამაში დასრულდება (მილიწამი).
const ADMIRE_TIME = 1200;
const SITE_HINT_RISE = 168;

/**
 * Building
 * სახლის აშენება მთაში: ბიჭი უროთი კლდიდან ქვას ამტვრევს და მონიშნულ ადგილას მიაქვს.
 */
class Building {
  constructor(scene) {
    this.scene = scene;
    this.hammer = new Tool(scene, scene.find("hammer"));
    this.rock = scene.find("rock");
    this.block = scene.find("block");
    this.site = scene.find("site");
    this.isBlockCarried = false;
    this.stage = 0;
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
    return id === "site" && this.isBlockCarried && !horse.isRidden;
  }

  act(id) {
    if (id === "hammer") this.hammer.take();
    else if (id === "rock") this.strike();
    else if (id === "block") this.takeBlock();
    else this.build();
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: კლდიდან ქვის მომტვრევა თუ მისი სახლთან მიტანა.
  guide() {
    const { block, hint, rock, scene, site } = this;
    if (this.isBlockCarried) hint.show({ x: site.x, y: site.y - SITE_HINT_RISE }, "block", 0.6);
    else if (scene.done.has("rock") && !block.picture.visible) hint.show({ x: rock.x, y: rock.label.y - 58 }, "hammer", 0.6);
    else hint.hide();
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

  build() {
    const { block, hammer, scene, site } = this;
    this.isBlockCarried = false;
    block.picture.setVisible(false);
    site.image = STAGES[this.stage];
    site.picture.setTexture(site.image);
    this.stage += 1;
    if (this.stage < STAGES.length) {
      this.guide();
      return;
    }
    this.hint.hide();
    hammer.leaveAt({ x: site.x + LEFT_HAMMER.x, y: site.y + LEFT_HAMMER.y }, site);
    scene.time.delayedCall(ADMIRE_TIME, () => scene.finish("building"));
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    this.hammer.settle();
    if (this.isBlockCarried) holdInArms(this.scene, this.block);
  }
}

export default Building;

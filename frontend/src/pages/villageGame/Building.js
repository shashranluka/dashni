import Hint from "./Hint";
import { holdInArms } from "./holdInArms";
import Saddlebag from "./Saddlebag";
import { ART_SCALE, BASELINE, IS_CALM } from "./sceneArt";
import SlabPile, { RISE } from "./SlabPile";
import Tool from "./Tool";

// კლდის წერტილიდან: სად დგას ბიჭი, როცა ურტყამს, და სად ვარდება მომტვრეული ქვა.
const STRIKER = { x: 72, y: -6 };
const FALLEN = { x: 60, y: 22 };
const STRIKE = { shake: 0.7, strikes: 1 };
// საიდან ვარდება: კლდის მხრიდან და ზემოდან.
const FALL = { x: 26, y: -58, time: 320 };
// ამდენი ქვა ეტევა ბიჭს ხელში, ამდენივე გროვდება კლდესთან და ხურჯინიდანაც ამდენს იღებს ერთად.
const ARMFUL = 3;
// ჩვეულებრივი სიჩქარის რა ნაწილით დადის ბიჭი, როცა ხელში 0, 1, 2 ან 3 ქვა უჭირავს.
const PACE = [1, 0.85, 0.7, 0.55];
// აშენებულის წერტილიდან: სად რჩება ურო, როცა საქმე აღარ არის.
const LEFT_HAMMER = { x: 74, y: 6 };
// რამდენ ხანს უყურებს მოთამაშე აშენებულს, სანამ თამაში დასრულდება (მილიწამი).
const ADMIRE_TIME = 1200;
const HINT_GAP = 28;
// შენობის ქვემოთ, სადაც წერია, რამდენი ქვა დევს უკვე.
const TALLY_DROP = 46;
// ცულს რომ არ დაემთხვეს, თუ ისიც ზურგზე აქვს.
const HAMMER_BACK = { x: 21, y: -13 };

/**
 * Building
 * სახლის აშენება და კოშკების აღდგენა მთაში: ბიჭი უროთი კლდიდან ქვებს ამტვრევს, თითო დარტყმით
 * თითოს, და მიაქვს: ხელით ან ცხენზე აკიდებული ხურჯინით. კედლები თითო ქვით იზრდება. მზა კედლებზე
 * ძელებს Carpentry დებს, სიპი ქვას კი Slating.
 */
class Building {
  constructor(scene) {
    this.scene = scene;
    // მშენებლობის გარდა ურო უღელტეხილის ლოდებსაც სჭირდება: RoadClearing.
    this.hammer = new Tool(scene, scene.find("hammer"), { back: HAMMER_BACK, jobs: 2 });
    this.rock = scene.find("rock");
    this.block = scene.find("block");
    // block პირველი დაცემული ქვაა, რომელსაც სახელი აწერია. დანარჩენები მასზე ეწყობა.
    this.fallen = 0;
    this.heap = new SlabPile(scene, ARMFUL - 1);
    this.armful = new SlabPile(scene, ARMFUL);
    this.bag = new Saddlebag(scene, scene.find("saddlebag"));
    // რასაც ქვები აკლია: ნიშანი პირველზე მიუთითებს. needBeams: კედლები აქვს და
    // ძელები აკლია. bare: ძელები აქვს და სიპი ქვა აკლია.
    this.unbuilt = ["site", "lowtower", "tower"].map((id) => this.plan(scene.find(id)));
    this.needBeams = [];
    this.bare = [];
    this.hint = new Hint(scene);
  }

  // laid: რამდენი ქვა დევს უკვე. rising: მზა კედლების ნახატი, რომელიც ქვემოდან ნელ-ნელა ჩნდება.
  plan(target) {
    const { scene } = this;
    const [walls, ...roof] = target.extraImages;
    return {
      target,
      walls,
      roof,
      laid: 0,
      rising: scene.addPicture(walls, target).setDepth(target.y + 0.1).setVisible(false),
      tally: scene.addLabel(target.x, target.y + TALLY_DROP, ""),
    };
  }

  get isBusy() {
    return this.hammer.isSwinging;
  }

  get pace() {
    return this.scene.horse.isRidden ? 1 : PACE[this.armful.count];
  }

  get hasFreeHands() {
    return this.armful.count === 0 && !this.bag.isCarried;
  }

  named(id) {
    if (id === "rock") this.guide();
  }

  // ქვა ხელში უჭირავს ან ხურჯინიდან იღებს.
  get hasBlock() {
    const { hero, horse } = this.scene;
    return this.armful.count > 0 || (this.bag.count > 0 && horse.isNear(hero));
  }

  canAct(id) {
    const { armful, bag, fallen, hammer, hasFreeHands, unbuilt } = this;
    const { done, horse } = this.scene;
    if (id === "hammer") return hammer.canTake;
    if (id === "rock") return done.has(id) && hammer.isInHand && fallen < ARMFUL && unbuilt.length > 0;
    if (horse.isRidden || this.scene.hasOtherLoad(this)) return false;
    if (id === "saddlebag") return bag.canTake && hasFreeHands;
    if (id === "horse") return done.has(id) && (bag.isCarried || (armful.count > 0 && bag.room > 0));
    if (id === "block") return done.has(id) && fallen > 0 && armful.count < ARMFUL && !bag.isCarried;
    return !bag.isCarried && this.hasBlock && unbuilt.some(({ target }) => target.id === id);
  }

  /** ცხენთან ხურჯინის გამო სხვა საქმეც შეიძლება: მასზე შეჯდომა მერე იქნება. */
  actionOf(id) {
    const { armful, bag, unbuilt } = this;
    if (id === "horse" && bag.isCarried) return "აჰკიდე ხურჯინი";
    if (id === "horse") return armful.count > 1 ? "ჩადე ქვები" : "ჩადე ქვა";
    const work = unbuilt.find(({ target }) => target.id === id);
    return work && this.portionFor(work) > 1 ? "დადე ქვები" : null;
  }

  // რამდენ ქვას დებს ერთად: რაც ხელში აქვს ან რასაც ხურჯინიდან ამოიღებს.
  portionFor({ target, laid }) {
    const { armful, bag } = this;
    return Math.min(armful.count || Math.min(bag.count, ARMFUL), target.stones - laid);
  }

  act(id) {
    if (id === "hammer") this.hammer.take();
    else if (id === "saddlebag") this.bag.take();
    else if (id === "horse") this.load();
    else if (id === "rock") this.strike();
    else if (id === "block") this.takeBlock();
    else this.build(this.unbuilt.find(({ target }) => target.id === id));
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: კლდიდან ქვის მომტვრევა თუ მისი ადგილზე მიტანა.
  guide() {
    const { armful, bag, fallen, hint, rock, scene, unbuilt } = this;
    const [work] = unbuilt;
    // ჯერ სახურავი: იქ Carpentry-ის ან Slating-ის ნიშანი ჩანს.
    if (!work || this.needBeams.length > 0 || this.bare.length > 0) {
      hint.hide();
      return;
    }
    const { x, y, picture, stones } = work.target;
    if (armful.count > 0 || bag.isFull || bag.count >= stones - work.laid) {
      hint.show({ x, y: y - picture.displayHeight * BASELINE - HINT_GAP }, "block", 0.6);
    } else if (scene.done.has("rock") && fallen === 0) {
      hint.show({ x: rock.x, y: rock.label.y - 58 }, "hammer", 0.6);
    } else hint.hide();
  }

  strike() {
    const { hammer, hint, rock, scene } = this;
    const side = scene.hero.x < rock.x ? -1 : 1;
    hint.hide();
    hammer.swing(rock, { x: rock.x + side * STRIKER.x, y: rock.y + STRIKER.y }, STRIKE, () => this.breakOff(side));
  }

  breakOff(side) {
    const { block, heap, rock, scene } = this;
    // შემდეგი ქვები პირველზე ეწყობა, საიდანაც არ უნდა დაარტყას.
    if (this.fallen === 0) {
      scene.moveItem(block, { x: rock.x + side * FALLEN.x, y: rock.y + FALLEN.y });
      heap.picture.setPosition(block.x, block.y - RISE).setDepth(block.y + 0.1);
    }
    this.heapUp(this.fallen + 1);
    this.drop(this.fallen === 1 ? block.picture : heap.top);
    if (scene.done.has("quarrying")) return;
    // პირველ ქვას სახელი ჯერ არ აწერია.
    block.marker.setX(block.x);
    scene.finish("quarrying");
  }

  // მიწაზე count ქვა დევს.
  heapUp(count) {
    const { block, heap, scene } = this;
    this.fallen = count;
    block.picture.setVisible(count > 0);
    heap.resize(Math.max(count - 1, 0));
    block.label.setVisible(count > 0 && scene.done.has("block")).setY(scene.labelY(block, block.picture) - heap.count * RISE);
  }

  drop(slab) {
    if (IS_CALM) return;
    const { x, y } = slab;
    const side = this.block.x < this.rock.x ? 1 : -1;
    slab.setPosition(x + side * FALL.x, y + FALL.y);
    this.scene.tweens.add({ targets: slab, x, y, duration: FALL.time, ease: "Bounce.easeOut" });
  }

  takeBlock() {
    this.armful.resize(this.armful.count + 1);
    this.heapUp(this.fallen - 1);
    this.guide();
  }

  load() {
    const { armful, bag } = this;
    if (bag.isCarried) {
      bag.hang();
      return;
    }
    const count = Math.min(armful.count, bag.room);
    armful.resize(armful.count - count);
    bag.count += count;
    this.guide();
  }

  build(work) {
    const { armful, bag, hammer } = this;
    const { target } = work;
    const count = this.portionFor(work);
    if (armful.count > 0) armful.resize(armful.count - count);
    else bag.count -= count;
    work.laid += count;
    this.raise(work);
    if (work.laid === target.stones) this.finishWalls(work);
    this.guide();
    if (this.unbuilt.length === 0) hammer.finishJob({ x: target.x + LEFT_HAMMER.x, y: target.y + LEFT_HAMMER.y }, target);
  }

  // კედლების ნახატიდან იმდენი ჩანს, რამდენი ქვაც დევს.
  raise({ target, laid, rising, tally }) {
    const { width, height } = rising;
    const ground = height * BASELINE;
    const top = ground - (ground - target.wallTop * ART_SCALE) * (laid / target.stones);
    rising.setVisible(true).setCrop(0, top, width, height - top);
    tally.setText(`${laid}/${target.stones}`).setVisible(true);
  }

  finishWalls(work) {
    const { target, walls, rising, tally } = work;
    rising.destroy();
    tally.destroy();
    this.scene.redraw(target, walls);
    this.unbuilt = this.unbuilt.filter((other) => other !== work);
    this.needBeams.push(work);
    this.scene.finish(walls);
  }

  /** ძელების ერთი შეკვრა დაიდო. ბოლოს მხოლოდ სიპი ქვაღა აკლია. */
  cover(work) {
    const { target, roof } = work;
    this.scene.redraw(target, roof.shift());
    if (roof.length > 1) return;
    this.needBeams = this.needBeams.filter((other) => other !== work);
    this.bare.push(work);
    this.scene.finish(target.image);
  }

  /** სიპი ქვაც დაეწყო: შენობა მზადაა. */
  complete(work) {
    const { scene } = this;
    const { target, roof } = work;
    scene.redraw(target, roof.shift());
    this.bare = this.bare.filter((other) => other !== work);
    this.guide();
    scene.time.delayedCall(ADMIRE_TIME, () => scene.finish(target.id));
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    this.hammer.settle();
    this.bag.settle();
    if (this.armful.count > 0) holdInArms(this.scene, this.armful);
  }
}

export default Building;

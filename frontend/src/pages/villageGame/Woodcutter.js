import { IS_CALM } from "./sceneArt";
import Tool from "./Tool";

const CHOP = { shake: 1.5, strikes: 5 };
// იმის წერტილიდან, რასაც ჭრის: რა მანძილზე დგას მჭრელი და სად რჩება ცული, როცა საჭირო აღარ არის.
const TREE = { stand: { x: 38, y: 3 }, axe: { x: 8, y: -20 } };
const LOG = { stand: { x: 66, y: 4 }, axe: { x: 0, y: 28 } };
const FALL = { angle: 84, time: 700 };

/**
 * Woodcutter
 * ცულის საქმე: ხის მოჭრა და მორის დათლა. extraImages ამბობს, რად იქცევა მოჭრილი, falls კი,
 * საით ეცემა ხე: 1 მარჯვნივ, -1 მარცხნივ.
 */
class Woodcutter {
  constructor(scene) {
    this.scene = scene;
    this.axe = new Tool(scene, scene.find("axe"));
    this.uncut = scene.jobs.filter(({ isWood }) => isWood);
    // რამდენი ხე და მორი დარჩა დასამუშავებელი, ახლანდელის ჩათვლით.
    this.left = this.uncut.length;
  }

  get isBusy() {
    return this.axe.isSwinging;
  }

  canAct(id) {
    if (id === "axe") return this.axe.canTake;
    const { done } = this.scene;
    return this.axe.isInHand && this.uncut.some((wood) => wood.id === id && (!wood.requires || done.has(wood.requires)));
  }

  act(id) {
    if (id === "axe") this.axe.take();
    else this.cut(this.uncut.find((wood) => wood.id === id));
  }

  cut(wood) {
    const { hero } = this.scene;
    const { stand } = wood.falls ? TREE : LOG;
    // ხე მჭრელისგან იქით ეცემა.
    const side = wood.falls ? -wood.falls : Math.sign(hero.x - wood.x) || 1;
    this.uncut = this.uncut.filter((other) => other !== wood);
    this.axe.swing(wood, { x: wood.x + side * stand.x, y: wood.y + stand.y }, CHOP, () => {
      if (wood.falls) this.fell(wood);
      else this.finish(wood);
    });
  }

  fell(tree) {
    this.scene.tweens.add({
      targets: tree.picture,
      angle: FALL.angle * tree.falls,
      duration: IS_CALM ? 0 : FALL.time,
      ease: "Quad.easeIn",
      onComplete: () => this.finish(tree),
    });
  }

  finish(wood) {
    const { axe, scene } = this;
    scene.redraw(wood, wood.extraImages[0]);
    wood.picture.setAngle(0);
    this.left -= 1;
    if (this.left === 0) {
      const spot = (wood.falls ? TREE : LOG).axe;
      axe.finishJob({ x: wood.x + spot.x, y: wood.y + spot.y }, wood);
    }
    scene.finish(wood.id);
  }

  settle() {
    this.axe.settle();
  }
}

export default Woodcutter;

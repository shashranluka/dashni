import Hint from "./Hint";
import { BASELINE, IS_CALM } from "./sceneArt";
import { framesOf } from "./sheets";

const LIFT_TIME = 500;
const HINT_RISE = { tree: 176, log: 62 };
const HINT_GAP = 28;

/**
 * Carpentry
 * ხის მასალა მთაში: მოჭრილი ხის მორი ძელებად ითლება და ცხენს შენობამდე მიაქვს. სახლსა და
 * კოშკებს ძელები სახურავად სჭირდება, საყველე კი მთლიანად ძელებისაა.
 */
class Carpentry {
  constructor(scene, building, cheesery) {
    this.scene = scene;
    this.building = building;
    this.cheesery = cheesery;
    // ძელები, რომლებიც ჯერ არ გამოყენებულა.
    this.beams = scene.jobs.filter(({ extraImages: [image] = [] }) => image === "beams");
    this.hint = new Hint(scene);
  }

  // რას აკლია ძელები და ვინ აშენებს მას: ის ახალ ნახატს თვითონ აჩვენებს.
  get works() {
    return [this.building, this.cheesery].flatMap((owner) => owner.needBeams.map((work) => ({ owner, work })));
  }

  canAct(id) {
    const { beams, scene, works } = this;
    const { done, tow } = scene;
    const bundle = beams.find((other) => other.id === id);
    if (bundle) return done.has(id) && works.length > 0 && tow.canTie(bundle);
    return beams.includes(tow.load) && tow.canUntie && works.some(({ work }) => work.target.id === id);
  }

  actionOf(id) {
    return this.beams.some((bundle) => bundle.id === id) ? "მიაბი ძელები" : "დადე ძელები";
  }

  act(id) {
    const { beams, scene, works } = this;
    const bundle = beams.find((other) => other.id === id);
    if (bundle) {
      scene.tow.tie(bundle);
      this.guide();
    } else this.lift(works.find(({ work }) => work.target.id === id));
  }

  finished() {
    this.guide();
  }

  // ნიშანი აჩვენებს, რა აკლია შენობას: ხე მოსაჭრელია, მორი დასათლელი თუ ძელები მისატანი.
  guide() {
    const { beams, building, cheesery, hint, scene } = this;
    const { done, tow } = scene;
    const isTowing = beams.includes(tow.load);
    // საყველეს ჯერი სახლის შემდეგაა, თუ ძელები უკვე გზაში არ არის.
    const [work] = [...building.needBeams, ...(done.has("site") || isTowing ? cheesery.needBeams : [])];
    const over = ({ x, y }, rise) => ({ x, y: y - rise });
    // ჯერ სიპი ქვა, თუ სადმე აკლია: იქ Slating-ის ნიშანი ჩანს.
    if (!work || (building.bare.length > 0 && !isTowing)) {
      hint.hide();
      return;
    }
    const { target } = work;
    const hewn = beams.find(({ id }) => done.has(id));
    const log = beams.find(({ requires }) => done.has(requires));
    if (isTowing) hint.show(over(target, target.picture.displayHeight * BASELINE + HINT_GAP), "beams", 0.27);
    else if (hewn) hint.show(over(hewn, HINT_RISE.log), framesOf("horse"), 0.19);
    else if (log) hint.show(over(log, HINT_RISE.log), "axe", 0.6);
    else {
      const gapTo = ({ x, y }) => Math.hypot(x - target.x, y - target.y);
      const [nearest] = beams.map(({ requires }) => scene.find(requires)).sort((a, b) => gapTo(a) - gapTo(b));
      hint.show(over(nearest, HINT_RISE.tree), "axe", 0.6);
    }
  }

  lift({ owner, work }) {
    const { scene } = this;
    const { target } = work;
    const bundle = scene.tow.untie();
    this.beams = this.beams.filter((other) => other !== bundle);
    this.hint.hide();
    bundle.picture.setDepth(target.y + 1);
    scene.tweens.add({
      targets: bundle.picture,
      x: target.x,
      y: target.y - target.picture.displayHeight * BASELINE,
      angle: 0,
      duration: IS_CALM ? 0 : LIFT_TIME,
      ease: "Sine.easeInOut",
      onComplete: () => {
        bundle.picture.setVisible(false);
        owner.cover(work);
        this.guide();
      },
    });
  }
}

export default Carpentry;

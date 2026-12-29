import BridgeWork from "./BridgeWork";
import Hint from "./Hint";
import Puller from "./Puller";
import { ART_SCALE, IS_CALM } from "./sceneArt";
import { framesOf } from "./sheets";
import { KNOT, LOAD_RISE } from "./Tow";

const LAY_TIME = 450;
const PLANKS = "planks";
const PILE = { step: 19, body: { width: 72, height: 14 } };
// ხიდის წერტილიდან: სად იცდის მორი ნაპირზე.
const WAITING_LOG = { x: 250, y: -40 };
// სად დგას ბიჭის ცხენი, რომელსაც მორი უჭირავს, და სადამდე მიჰყავს ბიჭს მდინარისკენ.
const HOLDER = { from: 390, to: 250, y: -22 };
// ბიჭი ცხენს წინ უდგას.
const LEADER_GAP = 82;
const LEADER_PACE = 0.4;
// ამ მანძილზე უკვე მისულია.
const REACHED = 8;
// ბიჭის ხელი მისი წერტილიდან.
const HAND = { x: -16, y: -52 };
// ბიჭის ფეხებიდან: სად წერია, საით წაიყვანოს ცხენი.
const WAY_SIGN = { x: -45, y: -148 };
// მუშაობისას ბიჭი იხრება.
const BEND = { depth: 0.86, time: 170 };
const SIGNS = {
  [PLANKS]: { texture: PLANKS, scale: 0.36 },
  rope: { texture: "rope", scale: 0.8, rise: 62 },
  horse: { texture: framesOf("horse"), scale: 0.19, rise: 130 },
};
// როგორია ერთი მორის გზა ნაპირიდან ხიდამდე: ბიჭი თოკს აბამს და გადააგდებს, გოგო ჭიმავს, ბიჭი
// თავის ცხენთან მიდის და აღვირით მდინარისკენ მიჰყავს.
const TIE = "tie";
const THROW = "throw";
const PULL = "pull";
const APPROACH = "approach";
const LEAD = "lead";

/**
 * TeamBridge
 * ბარის დიდი ხიდი. მორს ბიჭი ცხენით მდინარემდე მიათრევს, მეორე ბოლოზე თოკს აბამს და გოგოს
 * გადაუგდებს. გოგოს ცხენი მორს მარცხნიდან ქაჩავს, ბიჭისა კი მარჯვნიდან იჭერს, რომ მდინარეში არ
 * ჩავარდეს: მორი იმდენად მიდის, რამდენადაც ბიჭს აღვირით თავისი ცხენი მდინარისკენ მიჰყავს.
 * ფიცრებს ბოლოს ბიჭი აგებს.
 */
class TeamBridge extends BridgeWork {
  constructor(scene, bridge) {
    super(scene, bridge);
    const { extraImages, mendedImage, partner, planks, plankSpots } = bridge;
    this.partner = partner;
    this.puller = new Puller(scene, partner);
    this.step = TIE;
    this.isBusy = false;

    // როგორი ხდება ხიდი, როცა მორები დაიდება და მერე ფიცრების თითო შეკვრის შემდეგ.
    this.stages = [...extraImages.filter((image) => image.startsWith("long")), mendedImage];
    this.bundles = plankSpots.map((_, index) =>
      scene.addPicture(PLANKS, { x: planks.x, y: planks.y - index * PILE.step }).setDepth(planks.y),
    );
    this.pileObstacle = scene.addObstacle({ ...planks, body: PILE.body });
    this.sign = new Hint(scene);
    this.waySign = scene.addLabel(0, 0, "← მდინარისკენ");
    // მორის გზა მდინარეზე: საიდან მიდის, რამდენზე და რა ნაწილი გაიარა უკვე.
    this.way = null;
    this.passed = 0;
  }

  /** კამერა გოგოსაც უყურებს, სანამ თოკი გადაფრინდება, მერე კი მორს. */
  get watched() {
    if (this.step === LEAD) return this.log;
    const isNear = this.scene.nearId === this.bridge.id;
    return this.log && (this.isBusy || isNear) ? this.partner : null;
  }

  get pace() {
    return this.step === LEAD ? LEADER_PACE : 1;
  }

  canAct(id) {
    const { bridge, isBusy, puller, scene, stages, step } = this;
    if (isBusy || step === LEAD) return false;
    if (id !== bridge.id) return step === TIE && super.canAct(id);
    if (step === PULL) return true;
    if (scene.horse.isRidden) return false;
    if (step === THROW) return puller.isHome;
    return this.log ? this.canLay : stages.length > 0;
  }

  actionOf(id) {
    if (id !== this.bridge.id) return null;
    if (!this.log) return "დააგე ფიცრები";
    return { [TIE]: "მოაბი თოკი", [THROW]: "გადაუგდე თოკი", [PULL]: "გაქაჩე მორი" }[this.step];
  }

  /** ახლა გოგოს ჯერია. */
  isForPartner(id) {
    return id === this.bridge.id && this.step === PULL;
  }

  act(id) {
    if (id !== this.bridge.id) super.act();
    else if (!this.log) this.layPlanks();
    else if (this.step === TIE) this.tieRope();
    else this.throwRope();
  }

  // გოგომ თოკი დაჭიმა. ბიჭი თავის ცხენთან მიდის.
  actPartner() {
    this.begin();
    this.puller.pull(0, false);
    // გზაში ფიცრების გროვამ არ უნდა გააჩეროს.
    this.pileObstacle.body.enable = false;
    this.step = APPROACH;
  }

  /** საით მიდის ბიჭი, როცა ცხენს უვლის; undefined, თუ მოთამაშეს თავისუფლად მიჰყავს. */
  steer({ x }) {
    const { hero } = this.scene;
    if (this.step === LEAD) return { x: Math.min(Math.sign(x), 0), y: 0 };
    if (this.step !== APPROACH) return undefined;
    const spot = this.leaderSpot(HOLDER.from);
    const [dx, dy] = [spot.x - hero.x, spot.y - hero.y];
    if (Math.hypot(dx, dy) > REACHED) return { x: dx, y: dy };
    this.takeReins(spot);
    return { x: 0, y: 0 };
  }

  leaderSpot(holderX) {
    const { bridge } = this;
    return { x: bridge.x + holderX - LEADER_GAP, y: bridge.y + HOLDER.y + 2 };
  }

  takeReins(spot) {
    const { bridge, laidCount, log, scene } = this;
    const { x, y } = bridge.laid[laidCount];
    scene.hero.place(spot);
    scene.hero.view = "side";
    scene.hero.sprite.setFlipX(true);
    this.way = { x: log.x, y: log.y, dx: bridge.x + x - log.x, dy: bridge.y + y + LOAD_RISE - log.y };
    this.passed = 0;
    this.end(LEAD);
  }

  // მორი იმდენად მიდის, რამდენადაც ბიჭის ცხენი მდინარეს მიუახლოვდა.
  letOut() {
    const { bridge, log, puller, scene, way } = this;
    const { hero, horse } = scene;
    const [start, end] = [this.leaderSpot(HOLDER.from).x, this.leaderSpot(HOLDER.to).x];
    this.passed = Math.min(Math.max((start - hero.x) / (start - end), this.passed), 1);
    log.x = way.x + way.dx * this.passed;
    log.y = way.y + way.dy * this.passed;
    horse.walkHeld({ x: hero.x + LEADER_GAP, y: bridge.y + HOLDER.y }, hero.isWalking);
    puller.pull(-way.dx * this.passed, hero.isWalking);
    this.waySign.setPosition(hero.x + WAY_SIGN.x, hero.y + WAY_SIGN.y);
    if (this.passed === 1) this.dropLog();
  }

  begin() {
    this.isBusy = true;
    this.hint.hide();
    this.sign.hide();
  }

  end(step) {
    this.isBusy = false;
    this.step = step;
    this.guide();
  }

  // ბიჭი მდინარისკენ იხრება.
  bend() {
    const { hero, tweens } = this.scene;
    hero.view = "side";
    hero.sprite.setFlipX(true);
    if (IS_CALM) return;
    tweens.add({
      targets: hero.sprite,
      scaleY: { from: 1 / ART_SCALE, to: BEND.depth / ART_SCALE },
      duration: BEND.time,
      ease: "Sine.easeInOut",
      yoyo: true,
    });
  }

  // მორს მარცხენა ბოლოზე მეორე თოკიც ებმის. მარჯვენას ბიჭის ცხენი იჭერს.
  tieRope() {
    const { bridge, log, puller, scene } = this;
    this.begin();
    this.bend();
    scene.tow.hold();
    scene.horse.hold({ x: bridge.x + HOLDER.from, y: bridge.y + HOLDER.y });
    const duration = IS_CALM ? 0 : LAY_TIME;
    scene.tweens.add({ targets: log.picture, angle: 0, duration });
    scene.tweens.add({
      targets: log,
      x: bridge.x + WAITING_LOG.x,
      y: bridge.y + WAITING_LOG.y,
      duration,
      onComplete: () => {
        const { x, y } = this.knot;
        puller.layCoil({ x, y: y + LOAD_RISE });
        this.end(THROW);
      },
    });
  }

  throwRope() {
    const { hero } = this.scene;
    this.begin();
    this.bend();
    this.puller.throwFrom({ x: hero.x + HAND.x, y: hero.y + HAND.y }, () => this.end(PULL));
  }

  dropLog() {
    const { log, pileObstacle, puller, scene } = this;
    scene.tow.untie();
    scene.horse.release();
    // რუკაც ამ ადგილს აჩვენებს.
    log.y -= LOAD_RISE;
    log.picture.setPosition(log.x, log.y);
    pileObstacle.body.enable = true;
    this.laidCount += 1;
    this.step = TIE;
    puller.release(() => this.guide());
    this.finishLaying();
  }

  // თოკი მორის მარცხენა ბოლოს აბია.
  get knot() {
    const { body, picture } = this.log;
    return { x: picture.x - body.width / 2 + KNOT, y: picture.y };
  }

  finishLaying() {
    this.guide();
    if (this.log) return;
    this.logs.forEach(({ picture }) => picture.setVisible(false));
    this.scene.redraw(this.bridge, this.stages.shift());
    this.guide();
  }

  // ფიცრები ბიჭის ნაპირიდან გოგოსკენ ემატება.
  layPlanks() {
    const { bridge, bundles, scene } = this;
    const bundle = bundles.pop();
    this.begin();
    this.bend();
    scene.tweens.add({
      targets: bundle,
      x: bridge.x + bridge.plankSpots[bridge.plankSpots.length - bundles.length - 1],
      y: bridge.y - bridge.body.height / 2,
      duration: IS_CALM ? 0 : LAY_TIME,
      ease: "Sine.easeInOut",
      onComplete: () => {
        bundle.destroy();
        this.finishPlanks(this.stages.shift());
      },
    });
  }

  finishPlanks(image) {
    this.end(TIE);
    if (this.stages.length > 0) {
      this.scene.redraw(this.bridge, image);
      return;
    }
    this.pileObstacle.body.enable = false;
    this.scene.repair(this.bridge);
    this.scene.finish(`${this.bridge.id}-mended`);
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: ხე მოსაჭრელი თუ მორი მისაბმელი, BridgeWork-იდან იცის.
  guide() {
    const { bridge, log, partner, sign, stages, step, waySign } = this;
    const show = ({ texture, scale }, x, y) => sign.show({ x, y }, texture, scale);
    waySign.setVisible(step === LEAD);
    sign.hide();
    this.hint.hide();
    if (this.isBusy) return;
    if (!log) {
      if (stages.length > 0) show(SIGNS[PLANKS], bridge.x, bridge.y - bridge.signRise);
    } else if (step === TIE) super.guide();
    else if (step === THROW) show(SIGNS.rope, this.knot.x, this.knot.y - SIGNS.rope.rise);
    else if (step === PULL) show(SIGNS.horse, partner.horse.x, partner.horse.y - SIGNS.horse.rise);
  }

  // კადრის ბოლოს, როცა ყველა უკვე ახალ ადგილზეა.
  settle() {
    if (this.step === LEAD) this.letOut();
    if (this.log) this.puller.settle(this.knot);
  }
}

export default TeamBridge;

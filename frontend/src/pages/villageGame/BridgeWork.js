import Hint from "./Hint";
import { IS_CALM } from "./sceneArt";
import { framesOf } from "./sheets";

export const LAY_TIME = 450;

const HINT_RISE = { timber: 176, log: 62 };
// მორის ნახატი ნიშანში ამ სიგანისაა.
const LOG_SIGN = 28;

/**
 * BridgeWork
 * ხიდის აღდგენა: ნიშნიანი ხის მოჭრის მერე მორებს სათითაოდ ცხენი მიათრევს ხიდამდე. bridge.needs
 * ამბობს, რომელი მორები სჭირდება, მორის requires კი, რომელი ხისგანაა.
 */
class BridgeWork {
  constructor(scene, bridge) {
    this.scene = scene;
    this.bridge = bridge;
    this.logs = bridge.needs.map((id) => scene.find(id));
    this.laidCount = 0;
    this.hint = new Hint(scene);
  }

  // მორი, რომლის ჯერიცაა.
  get log() {
    return this.logs[this.laidCount];
  }

  // მორი ცხენმა ხიდთან მოათრია.
  get canLay() {
    const { log, scene } = this;
    return Boolean(log) && scene.tow.load === log && scene.tow.canUntie;
  }

  named(id) {
    if (id === "axe" || id === this.bridge.id) this.guide();
  }

  finished(job) {
    if (job === this.log?.requires) this.guide();
  }

  canAct(id) {
    const { bridge, log, scene } = this;
    const { done, tow } = scene;
    if (id === bridge.id) return done.has(id) && this.canLay;
    return log?.id === id && done.has(log.requires) && tow.canTie(log);
  }

  act(id) {
    if (id === this.bridge.id) {
      this.lay();
      return;
    }
    this.scene.tow.tie(this.log);
    this.guide();
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: ხე მოსაჭრელი, მორი მისაბმელი თუ ხიდზე დასადები.
  guide() {
    const { bridge, hint, log, scene } = this;
    const over = ({ x, y }, rise) => ({ x, y: y - rise });
    if (!log) hint.hide();
    else if (scene.tow.load === log) hint.show(over(bridge, bridge.signRise), log.image, LOG_SIGN / log.body.width);
    else if (scene.done.has(log.requires)) hint.show(over(log, HINT_RISE.log), framesOf("horse"), 0.19);
    else hint.show(over(scene.find(log.requires), HINT_RISE.timber), "axe", 0.6);
  }

  lay() {
    const { bridge, hint, scene } = this;
    const spot = bridge.laid[this.laidCount];
    const log = scene.tow.untie();
    this.laidCount += 1;
    hint.hide();
    // რუკაც ამ ადგილს აჩვენებს.
    log.x = bridge.x + spot.x;
    log.y = bridge.y + spot.y;
    log.picture.setDepth(0.5);
    scene.tweens.add({
      targets: log.picture,
      x: log.x,
      y: log.y,
      angle: 0,
      duration: IS_CALM ? 0 : LAY_TIME,
      ease: "Sine.easeInOut",
      onComplete: () => this.finishLaying(),
    });
  }

  finishLaying() {
    this.guide();
    if (this.log) return;
    this.logs.forEach(({ picture }) => picture.setVisible(false));
    this.finishLogs();
  }

  finishLogs() {
    this.mend();
  }

  mend() {
    this.scene.repair(this.bridge);
    this.scene.finish(`${this.bridge.id}-mended`);
  }
}

export default BridgeWork;

import Hint from "./Hint";
import { framesOf } from "./sheets";

const HINT_RISE = { timber: 176, log: 62 };
// მორის ნახატი ნიშანში ამ სიგანისაა.
const LOG_SIGN = 28;

/**
 * BridgeWork
 * მორების მოტანა ხიდისთვის: ნიშნიანი ხის მოჭრის მერე მათ სათითაოდ ცხენი მიათრევს. bridge.needs
 * ამბობს, რომელი მორები სჭირდება, მორის requires კი, რომელი ხისგანაა. როგორ იდება ისინი ხიდზე,
 * TeamBridge.js-შია.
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
    if (id === "axe") this.guide();
  }

  finished(job) {
    if (job === this.log?.requires) this.guide();
  }

  canAct(id) {
    const { log, scene } = this;
    const { done, tow } = scene;
    return log?.id === id && done.has(log.requires) && tow.canTie(log);
  }

  act() {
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
}

export default BridgeWork;

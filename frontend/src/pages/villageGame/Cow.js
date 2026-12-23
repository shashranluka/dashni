import Hint from "./Hint";

// გომურის წერტილიდან: სადამდე მიერეკება პერსონაჟი და სად დგას ძროხა შიგნით. ზღურბლიდან
// შიგნით ის თვითონ შედის.
const DOORSTEP = { x: 0, y: 34, body: { width: 26, height: 14 } };
const STALL = { x: 0, y: -10 };
// გზა ზღურბლის გარშემო უჯრებთან მთავრდება და არა ზუსტად მასთან.
const AT_DOORSTEP = 50;

// ამაზე ახლოს მოსული პერსონაჟი ძროხას მიერეკება. რაც უფრო ახლოსაა, მით უფრო ჩქარა მიდის.
const PUSH_DISTANCE = 170;
const CLOSE_DISTANCE = 60;
const SPEED = { min: 100, max: 210, entering: 80 };
// სიჩქარე, რომელზეც სიარულის კადრები ფეხების ნაბიჯს ერგება.
const PACE = 114;
// თუ პერსონაჟი წინ უდგას, არ მიდის: ეს ზღვარი გზასა და მისკენ მიმართულებას შორის კუთხის
// კოსინუსია.
const AHEAD = 0.3;
const WAY_STEPS = 7;
// ამაზე ნაკლებად გვერდზე თუ მიდის, მხარეს არ იცვლის.
const SIDEWAYS = 0.35;

const move = ({ x, y }, by) => ({ x: x + by.x, y: y + by.y });

/**
 * Cow
 * ძროხა: როცა მასაც და გომურსაც სახელი აწერია, პერსონაჟი უკნიდან მიუახლოვდება და გომურში
 * შერეკავს. იქ უკვე მოწველა შეიძლება.
 */
class Cow {
  constructor(scene, item, barn) {
    this.scene = scene;
    this.item = item;
    this.doorstep = { ...move(barn, DOORSTEP), body: DOORSTEP.body };
    this.stall = move(barn, STALL);
    this.wayHome = null;
    this.isEntering = false;
    this.isHome = false;
    this.hint = new Hint(scene);
  }

  /** სახელი ძროხას ან გომურს დაეწერა. */
  prepare() {
    const { done } = this.scene;
    if (!done.has("cow")) return;
    this.askFor("barn", 0.11);
    if (!done.has("barn")) return;
    this.item.obstacle.body.enable = false;
    this.wayHome = this.scene.findWay(this.doorstep);
  }

  // რა სჭირდება ახლა: ნიშანი სიტყვის ზემოთაა, რომ არ დაფაროს.
  askFor(image, scale) {
    this.hint.show({ x: this.item.x, y: this.item.label.y - 58 }, image, scale);
  }

  update(delta) {
    if (!this.wayHome || this.isHome) return;
    if (this.isEntering) {
      this.walk(this.stall, SPEED.entering, delta);
      return;
    }
    const step = this.wayHome(this.item, WAY_STEPS);
    const speed = step ? this.pushSpeed(step) : 0;
    if (speed) this.walk(step, speed, delta);
    else this.stand();
    this.isEntering = Math.hypot(this.doorstep.x - this.item.x, this.doorstep.y - this.item.y) < AT_DOORSTEP;
  }

  // რა სიჩქარით აიძულებს პერსონაჟი step-ისკენ წასვლას; 0, თუ შორსაა ან წინ უდგას.
  pushSpeed(step) {
    const { item } = this;
    const { hero } = this.scene;
    const toHero = { x: hero.x - item.x, y: hero.y - item.y };
    const toStep = { x: step.x - item.x, y: step.y - item.y };
    const distance = Math.hypot(toHero.x, toHero.y);
    const isAhead = toHero.x * toStep.x + toHero.y * toStep.y > AHEAD * distance * Math.hypot(toStep.x, toStep.y);
    if (distance > PUSH_DISTANCE || isAhead) return 0;
    const closeness = Math.min((PUSH_DISTANCE - distance) / (PUSH_DISTANCE - CLOSE_DISTANCE), 1);
    return SPEED.min + (SPEED.max - SPEED.min) * closeness;
  }

  walk(target, speed, delta) {
    this.hint.hide();
    const { scene, item } = this;
    const dx = target.x - item.x;
    const dy = target.y - item.y;
    const distance = Math.hypot(dx, dy);
    const part = Math.min((speed * delta) / 1000 / distance, 1);
    if (Math.abs(dx) > distance * SIDEWAYS) item.picture.setFlipX(dx < 0);
    scene.moveItem(item, { x: item.x + dx * part, y: item.y + dy * part });
    scene.playStep(item.picture, "cow-walk");
    item.picture.anims.timeScale = speed / PACE;
    if (this.isEntering && part === 1) this.settleIn();
  }

  stand() {
    this.item.picture.anims.timeScale = 1;
    this.scene.playIdle(this.item.picture, "cow-idle");
  }

  settleIn() {
    this.isHome = true;
    this.item.picture.setFlipX(false);
    this.stand();
    this.askFor("barrel", 0.8);
  }
}

export default Cow;

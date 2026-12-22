import { ART_SCALE, BASELINE } from "./sceneArt";
import Steering from "./Steering";
import { framesOf, HERO_VIEWS, SHEETS } from "./sheets";

const BODY = { width: 26, height: 14 };

/**
 * Hero
 * ერთი პერსონაჟი: მისი ნახატი, კლავიშები და მოძრაობა. საით შეუძლია წასვლა და
 * რას აკეთებს ქვებთან და საგნებთან, ამას PlaceScene წყვეტს.
 */
class Hero {
  constructor(scene, description) {
    this.scene = scene;
    this.id = description.id;
    this.description = description;
    this.steering = new Steering(scene, description.keys, true);
    this.view = HERO_VIEWS[0];

    const sheet = SHEETS[this.id];
    this.sprite = scene.physics.add
      .sprite(0, 0, framesOf(this.id), 0)
      .setOrigin(0.5, BASELINE)
      .setScale(1 / ART_SCALE)
      .setCollideWorldBounds(true);

    // body-ის ზომა ნახატის საკუთარ პიქსელებში იზომება, ამიტომ ART_SCALE-ზე მრავლდება.
    this.sprite.body
      .setSize(BODY.width * ART_SCALE, BODY.height * ART_SCALE, false)
      .setOffset(
        ((sheet.width - BODY.width) / 2) * ART_SCALE,
        (sheet.height * BASELINE - BODY.height) * ART_SCALE,
      );

    this.place(scene.place.heroStart);
  }

  get x() {
    return this.sprite.x;
  }

  get y() {
    return this.sprite.y;
  }

  get velocity() {
    return this.sprite.body.velocity;
  }

  get isWalking() {
    return this.velocity.x !== 0 || this.velocity.y !== 0;
  }

  get height() {
    return this.sprite.displayHeight;
  }

  walk({ x, y }, speed) {
    if (!x && !y) {
      this.stop();
      return;
    }
    // setLength იმისთვის, რომ დიაგონალზე სიარული უფრო სწრაფი არ გამოვიდეს.
    this.velocity.set(x, y).setLength(speed);
    this.view = [x !== 0 && "side", y !== 0 && (y < 0 ? "up" : "down")].filter(Boolean).join("-");
    this.sprite.setFlipX(x < 0);
    this.scene.playStep(this.sprite, `${this.id}-walk-${this.view}`);
  }

  stop() {
    this.sprite.setVelocity(0);
    this.scene.playIdle(this.sprite, `${this.id}-idle-${this.view}`);
  }

  release() {
    this.steering.release();
    this.stop();
  }

  // ახალ ადგილას გადაჰყავს: იქ მოთამაშისკენ იყურება.
  place(spot) {
    this.view = HERO_VIEWS[0];
    this.sprite.setFlipX(false).body.reset(spot.x, spot.y);
  }

  // კადრის ბოლოს, როცა ახალ ადგილზეა. საზღვარს გადაცდენილს უახლოეს სავალ წერტილზე
  // აბრუნებს: ირიბ კიდეს ასე მიუყვება.
  settle(area) {
    if (area) {
      const { x, y } = area.keep(this);
      this.sprite.setPosition(x, y);
    }
    // ვინც უფრო დაბლა დგას, ის უფრო ახლოსაა და წინ უნდა დაიხატოს.
    this.sprite.setDepth(this.y);
  }

  distanceTo({ x, y, body }) {
    const dx = Math.max(Math.abs(this.x - x) - (body.width + BODY.width) / 2, 0);
    const dy = Math.max(y - body.height - this.y, this.y - BODY.height - y, 0);
    return Math.hypot(dx, dy);
  }
}

export default Hero;

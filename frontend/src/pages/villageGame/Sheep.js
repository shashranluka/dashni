import { IS_CALM } from "./sceneArt";

const FEET = { width: 26, height: 14 };

// ამაზე ახლოს მოსულ ძაღლს გაურბის. რაც უფრო ახლოსაა, მით უფრო ჩქარა. თუ გვერდით სხვა
// ცხვარი უკვე გარბის, ძაღლს უფრო შორიდანაც ერიდება: ფარა ერთად იძვრის.
const FEAR = 165;
const HERD_FEAR = 240;
const CLOSE_DISTANCE = 60;
const SPEED = { min: 110, max: 230, entering: 110 };
// სიჩქარე, რომელზეც სიარულის კადრები ფეხების ნაბიჯს ერგება.
const PACE = 140;
const EASE_TIME = 140;
const STANDING_SPEED = 20;

// ამ მანძილზე ცხვრები ერთმანეთს ხედავენ და ერთად იკრიბებიან, ძალიან ახლოს კი აღარ მიდიან.
const HERD_DISTANCE = 280;
const NEXT_TO = 120;
const ELBOW_ROOM = 62;
const PULL = { home: 1.1, herd: 0.45, room: 1.3 };

// თუ გასაქცევი აღარ აქვს (კიდე ან ქვაა), ძაღლს გვერდს უვლის და ამდენ ხანს (მილიწამი)
// სადგომისკენ გარბის. უამისოდ კუთხეში გაიჭედებოდა.
const BOLT_TIME = 900;
const LOOK_AHEAD = 32;

const WAY_STEPS = 7;
// გზას ამაზე ხშირად არ ეძებს (მილიწამი): ძველ მოწყობილობას ხუთივესთვის გაუჭირდებოდა.
const WAY_PAUSE = 120;
const AT_GATE = 60;
// ამაზე ნაკლებად გვერდზე თუ მიდის, მხარეს არ იცვლის.
const SIDEWAYS = 0.35;

const gapBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** ერთეულოვანი მიმართულება from-იდან to-მდე. */
const headingTo = (from, to) => {
  const distance = gapBetween(from, to) || 1;
  return { x: (to.x - from.x) / distance, y: (to.y - from.y) / distance };
};

const sum = (...parts) =>
  parts.reduce((total, [{ x, y }, weight]) => ({ x: total.x + x * weight, y: total.y + y * weight }), { x: 0, y: 0 });

/**
 * Sheep
 * ერთი ცხვარი: ძოვს, სანამ ძაღლი არ მიუახლოვდება. მერე მას გაურბის, თან დანარჩენებისკენ
 * და სადგომისკენ იწევს. ჭიშკართან მისული შიგნით თვითონ შედის.
 */
class Sheep {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.velocity = { x: 0, y: 0 };
    this.isRunning = false;
    this.bolting = 0;
    this.step = null;
    this.sinceStep = WAY_PAUSE;
    // წერტილები ჭიშკრიდან თავის ადგილამდე; null, სანამ გარეთაა.
    this.wayIn = null;
    this.isHome = false;

    // უჩინარი მართკუთხედი, რომელსაც გაქცეულს დაბრკოლებები აჩერებს.
    this.feet = scene.add.zone(item.x, item.y, FEET.width, FEET.height).setOrigin(0.5, 1);
    scene.physics.add.existing(this.feet);
    scene.physics.add.collider(this.feet, scene.obstacles);

    this.stand();
    // ყველა ერთდროულად რომ არ ძოვდეს.
    if (!IS_CALM) item.picture.anims.setProgress(Math.random());
  }

  get isOutside() {
    return !this.wayIn;
  }

  /**
   * @param {{ x: number, y: number }} dog
   * @param {Sheep[]} herd - დანარჩენი ცხვრები, რომლებიც ჯერ გარეთ არიან
   * @param {{ x: number, y: number }} hero - მას გვერდს უვლის
   * @param {(from: object, steps: number) => object | null} wayHome
   */
  flee(dog, herd, hero, wayHome, delta) {
    const { item, velocity } = this;
    const distance = gapBetween(item, dog);
    const isHerdRunning = herd.some((mate) => mate.isRunning && gapBetween(mate.item, item) < NEXT_TO);
    this.bolting = Math.max(this.bolting - delta, 0);
    this.isRunning = this.bolting > 0 || distance < (isHerdRunning ? HERD_FEAR : FEAR);

    let wanted = { x: 0, y: 0 };
    if (this.isRunning) {
      const heading = this.heading(dog, herd, hero, this.stepHome(wayHome, delta));
      const closeness = Math.min(Math.max((FEAR - distance) / (FEAR - CLOSE_DISTANCE), 0), 1);
      const speed = (SPEED.min + (SPEED.max - SPEED.min) * closeness) / (Math.hypot(heading.x, heading.y) || 1);
      wanted = { x: heading.x * speed, y: heading.y * speed };
    }
    const ease = Math.min(delta / EASE_TIME, 1);
    velocity.x += (wanted.x - velocity.x) * ease;
    velocity.y += (wanted.y - velocity.y) * ease;
    if (!this.isRunning && Math.hypot(velocity.x, velocity.y) < STANDING_SPEED) {
      this.velocity = { x: 0, y: 0 };
      this.stand();
    } else {
      this.showWalk(velocity);
    }
    this.feet.body.velocity.set(this.velocity.x, this.velocity.y);
  }

  stepHome(wayHome, delta) {
    this.sinceStep += delta;
    if (this.sinceStep >= WAY_PAUSE) {
      this.sinceStep = 0;
      this.step = wayHome(this.item, WAY_STEPS);
    }
    return this.step;
  }

  // ძაღლი თუ უკნიდანაა, სადგომისკენ მიდის, თუ წინ უდგას, მას ერიდება.
  heading(dog, herd, hero, step) {
    const { item } = this;
    const away = headingTo(dog, item);
    const home = step ? headingTo(item, step) : { x: 0, y: 0 };
    const ahead = { x: item.x + away.x * LOOK_AHEAD, y: item.y + away.y * LOOK_AHEAD };
    if (step && !this.bolting && !this.scene.isFree(ahead)) this.bolting = BOLT_TIME;

    const room = [hero, ...herd.map((mate) => mate.item)]
      .map((other) => [headingTo(other, item), Math.max(1 - gapBetween(other, item) / ELBOW_ROOM, 0) * PULL.room]);
    if (this.bolting) return sum([home, 1], ...room);

    const agreement = Math.max((away.x * home.x + away.y * home.y + 0.4) / 1.4, 0);
    const near = herd.filter((mate) => gapBetween(mate.item, item) < HERD_DISTANCE);
    const together = near.map((mate) => [headingTo(item, mate.item), PULL.herd / near.length]);
    return sum([away, 1], [home, PULL.home * agreement], ...together, ...room);
  }

  isAt(gate) {
    return gapBetween(this.item, gate) < AT_GATE;
  }

  /** სათითაოდ მიჰყვება წერტილებს, ძაღლს აღარ ერიდება: შიგნით შედის ან მოსაწველად გამოდის. */
  follow(spots, onArrive) {
    this.wayIn = spots;
    this.onArrive = onArrive;
    this.isHome = false;
    this.isRunning = false;
    this.feet.body.enable = false;
  }

  walkIn(delta) {
    const { item, scene } = this;
    const [spot] = this.wayIn;
    const distance = gapBetween(item, spot);
    const part = distance ? Math.min((SPEED.entering * delta) / 1000 / distance, 1) : 1;
    const heading = headingTo(item, spot);
    scene.moveItem(item, { x: item.x + (spot.x - item.x) * part, y: item.y + (spot.y - item.y) * part });
    this.showWalk({ x: heading.x * SPEED.entering, y: heading.y * SPEED.entering });
    if (part < 1) return;
    this.wayIn.shift();
    this.isHome = this.wayIn.length === 0;
    if (!this.isHome) return;
    this.stand();
    this.onArrive();
  }

  showWalk({ x, y }) {
    const { picture } = this.item;
    const speed = Math.hypot(x, y);
    if (Math.abs(x) > speed * SIDEWAYS) picture.setFlipX(x < 0);
    this.scene.playStep(picture, "sheep-walk");
    picture.anims.timeScale = Math.min(Math.max(speed / PACE, 0.6), 1.7);
  }

  stand() {
    this.item.picture.anims.timeScale = 1;
    this.scene.playIdle(this.item.picture, "sheep-idle");
  }

  // კადრის ბოლოს: გაქცეულის ფეხები უკვე ახალ ადგილზეა.
  settle() {
    if (!this.isOutside || (!this.velocity.x && !this.velocity.y)) return;
    this.scene.moveItem(this.item, this.scene.place.area.keep(this.feet));
    this.feet.setPosition(this.item.x, this.item.y);
  }
}

export default Sheep;

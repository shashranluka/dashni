import { turnTo } from "./sheets";

// დავალებები, რომლებსაც თავისით ასრულებს. მართვა სამივეს აჩერებს.
const COME = "come";
const SEARCH = "search";
const LEAD = "lead";

const MAX_SPEED = 480;
// ამაზე შორიდან პერსონაჟთან გზით მოდის და ხეებს, ქვებსა და მდინარეს უვლის. ახლოს უკვე
// პირდაპირ მიდის.
const NEAR = 180;
// ამაზე ნაკლები გადაადგილების გამო გზას თავიდან არ ითვლის.
const MOVED = 20;
// რამდენი უჯრით წინ იყურება, როცა გზას მიჰყვება, და რამდენით უსწრებს პერსონაჟს, როცა
// გზას თვითონ აჩვენებს.
const WAY_STEPS = 7;
const LEAD_STEPS = 11;
// ამ მანძილზე უკვე მოსულია, თუნდაც პერსონაჟი მიდიოდეს.
const ARRIVED = 50;
// აღვირით მიმავალი პერსონაჟს ამ მანძილზე მიჰყვება.
const REIN = 70;

// ადგილიდან მაშინ იძვრის, როცა მიზანი RUN_FROM-ზე შორსაა, და STOP_AT-თან ჩერდება.
// ეს ზღვრები რომ ერთი იყოს, მიზანთან მისული შეკრთებოდა ხოლმე.
const RUN_FROM = 26;
const STOP_AT = 7;
// რამდენ მილიწამში აღწევს სრულ სიჩქარეს: ერთბაშად არ იძვრის და არ ჩერდება.
const EASE_TIME = 110;
// ამაზე ნელა უკვე დგას.
const STANDING_SPEED = 25;
// ხედს ამაზე ხშირად არ იცვლის (მილიწამი), თორემ მოხვევისას ნახატი ციმციმებდა.
const TURN_PAUSE = 180;

// ფეხების ადგილი ისეთივეა, როგორც პერსონაჟის: სადაც ის გაივლის, დამხმარეც გაეტევა.
const FEET = { width: 26, height: 14 };

const gapBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Helper
 * ცხენი ან ძაღლი, რომელსაც სახელი უკვე აწერია. დგას იქ, სადაც დატოვეს, სანამ მოთამაშე
 * არ მართავს, არ დაუძახებს ან ქვას არ მოაძებნინებს.
 */
class Helper {
  constructor(scene, item, description, steering) {
    this.scene = scene;
    this.item = item;
    this.description = description;
    this.steering = steering;
    // ცხენზე ზის პერსონაჟი: ამ დროს მას HorseRide ხატავს.
    this.isRidden = false;
    // ცხენს მორი უჭირავს: თვითონ არსად მიდის, სანამ არ გაუშვებს.
    this.isHeld = false;
    this.isSteered = false;
    this.isRunning = false;
    // კამერა მასაც უყურებს: მართვის დაწყებიდან მანამ, სანამ პერსონაჟი თავის გზაზე არ წავა.
    this.isWatched = false;
    this.task = null;
    this.stone = null;
    this.wayToStone = null;
    // სად იდგა პერსონაჟი, როცა მისკენ გზა ბოლოს გამოითვალა.
    this.meeting = null;
    this.wayToMeeting = null;
    this.velocity = { x: 0, y: 0 };
    this.turn = "";
    this.sinceTurn = 0;

    // უჩინარი მართკუთხედი, რომელსაც მართვისას დაბრკოლებები აჩერებს.
    this.feet = scene.add.zone(item.x, item.y, FEET.width, FEET.height).setOrigin(0.5, 1);
    scene.physics.add.existing(this.feet);
    scene.physics.add.collider(this.feet, scene.obstacles);
  }

  get id() {
    return this.description.id;
  }

  /** მოთამაშემ სხვა დამხმარე აირჩია. */
  leave() {
    this.stop();
    if (!this.isRidden) this.stand();
  }

  stop() {
    this.task = null;
    this.isRunning = false;
    this.isSteered = false;
    this.velocity = { x: 0, y: 0 };
    this.feet.body.velocity.set(0);
  }

  come() {
    this.start(COME);
  }

  /** პერსონაჟს ცხენი აღვირით მიჰყავს. */
  lead() {
    this.start(LEAD);
  }

  letGo() {
    if (this.isLed) this.task = null;
  }

  get isLed() {
    return this.task === LEAD;
  }

  /** პერსონაჟს ქვასთან მიუძღვის. */
  search(stone) {
    this.start(SEARCH);
    this.stone = stone;
    this.wayToStone = this.scene.findWay(stone);
  }

  start(task) {
    this.task = task;
    this.meeting = null;
    this.isWatched = true;
  }

  /** პერსონაჟი ქვასთან მივიდა ან სიტყვა უმისოდაც დაწერა. */
  endSearch(id) {
    if (this.task === SEARCH && this.stone.id === id) this.task = null;
  }

  update(delta) {
    this.feet.body.velocity.set(0);
    this.isSteered = false;
    if (this.isRidden || this.isHeld) return;

    const { hero, camera } = this.scene;
    const wanted = this.steering.direction();
    if ((wanted.x || wanted.y) && camera.canSee(this.item)) {
      this.isWatched = true;
      this.steer(camera.keepInView(this.item, wanted), delta);
      return;
    }

    const goal = this.goal();
    const hasArrived = !goal.isPassing && gapBetween(this.item, goal) < (hero.isWalking ? ARRIVED : STOP_AT);
    if (this.task === COME && hasArrived) this.task = null;
    this.runTo(goal, delta);
    if (hero.isWalking && !this.task) this.isWatched = false;
  }

  steer({ x, y }, delta) {
    this.stop();
    if (!x && !y) {
      this.stand();
      return;
    }
    this.isSteered = true;
    this.showRun(this.feet.body.velocity.set(x, y).setLength(this.description.speed), delta);
  }

  goal() {
    const { hero } = this.scene;
    if (!this.task) return this.item;
    if (!this.isNearHero()) return this.stepToHero();
    if (this.isLed) return this.behindHero();
    return (this.task === SEARCH && this.wayToStone(hero, LEAD_STEPS)) || this.besideHero();
  }

  // ახლოს ყოფნა არ კმარა: უღელტეხილზე მათ შორის შეიძლება კლდე იყოს.
  isNearHero() {
    const { hero, place } = this.scene;
    return gapBetween(this.item, hero) <= NEAR && place.area.isOpen(this.item, hero);
  }

  // გზა იქამდეა გამოთვლილი, სადაც პერსონაჟი მაშინ იდგა. ყოველ კადრზე თავიდან გამოთვლა ძველ
  // მოწყობილობას გაუჭირდებოდა, ამიტომ შორიდან ძველ გზასაც მიჰყვება, ახლოს კი ახალს ითვლის.
  stepToHero() {
    const { x, y } = this.scene.hero;
    const { meeting, item } = this;
    if (!meeting || gapBetween(meeting, { x, y }) > Math.max(gapBetween(item, meeting) / 3, MOVED)) {
      this.meeting = { x, y };
      this.wayToMeeting = this.scene.findWay({ x, y, body: FEET });
    }
    const step = this.wayToMeeting(item, WAY_STEPS);
    return step ? { ...step, isPassing: true } : { x, y };
  }

  // აღვირის სიგრძეზე, საიდანაც მიჰყვება. სანამ აღვირი მოშვებულია, დგას.
  behindHero() {
    const { hero } = this.scene;
    const { x, y } = this.item;
    const part = REIN / Math.max(gapBetween(this.item, hero), REIN);
    return { x: hero.x + (x - hero.x) * part, y: hero.y + (y - hero.y) * part };
  }

  // პერსონაჟის გვერდით, იმ მხარეს, საიდანაც მოდის. თუ იქ სახლი ან ხე დგას, მეორე მხარეს.
  besideHero() {
    const { scene } = this;
    const { hero } = scene;
    const near = this.item.x < hero.x ? -1 : 1;
    const spots = [near, -near].map((side) => ({ x: hero.x + side * this.description.sideDistance, y: hero.y + 2 }));
    return spots.find((spot) => scene.isFree(spot)) ?? { x: hero.x, y: hero.y };
  }

  runTo(goal, delta) {
    const { item, velocity } = this;
    const dx = goal.x - item.x;
    const dy = goal.y - item.y;
    const distance = Math.hypot(dx, dy);
    if (distance < STOP_AT) this.isRunning = false;
    if (distance > RUN_FROM || goal.isPassing) this.isRunning = true;

    // რაც უფრო ჩამორჩა, მით უფრო სწრაფად გარბის. გზაში შემდეგ წერტილთან არ ანელებს.
    const speed = goal.isPassing ? MAX_SPEED : Math.min(distance * 5, MAX_SPEED);
    const pull = this.isRunning && distance > 0 ? speed / distance : 0;
    const ease = Math.min(delta / EASE_TIME, 1);
    velocity.x += (dx * pull - velocity.x) * ease;
    velocity.y += (dy * pull - velocity.y) * ease;

    if (Math.hypot(velocity.x, velocity.y) < STANDING_SPEED && !this.isRunning) {
      this.lookAtHero(delta);
      this.stand();
      return;
    }
    const next = { x: item.x + (velocity.x * delta) / 1000, y: item.y + (velocity.y * delta) / 1000 };
    this.scene.moveItem(item, this.scene.place.area.keep(next));
    this.showRun(velocity, delta);
  }

  // კადრის ბოლოს: მართვისას ფეხები უკვე ახალ ადგილზეა, სხვა დროს კი თვითონ მიჰყვება.
  settle() {
    if (this.isSteered) this.scene.moveItem(this.item, this.scene.place.area.keep(this.feet));
    this.feet.setPosition(this.item.x, this.item.y);
  }

  showRun({ x, y }, delta) {
    const { item } = this;
    const speed = Math.hypot(x, y);
    if (Math.abs(x) > STANDING_SPEED) item.picture.setFlipX(x < 0);
    this.lookAt(x, y, delta);
    this.scene.playStep(item.picture, `${this.id}-run${this.turn}`);
    item.picture.anims.timeScale = Math.min(Math.max(speed / this.description.pace, 0.6), 1.6);
  }

  // გვერდით მდგომ პერსონაჟს უყურებს. თუ ზედ მასთან დგას, მხარეს არ იცვლის.
  lookAtHero(delta) {
    const { hero } = this.scene;
    const dx = hero.x - this.item.x;
    const dy = hero.y - this.item.y;
    if (Math.hypot(dx, dy) < this.description.sideDistance / 2) return;
    this.lookAt(dx, dy, delta);
    this.item.picture.setFlipX(dx < 0);
  }

  lookAt(dx, dy, delta) {
    this.sinceTurn += delta;
    const turn = turnTo(dx, dy, this.turn);
    if (turn === this.turn || this.sinceTurn < TURN_PAUSE) return;
    this.turn = turn;
    this.sinceTurn = 0;
  }

  stand() {
    this.item.picture.anims.timeScale = 1;
    this.scene.playIdle(this.item.picture, `${this.id}-idle${this.turn}`);
  }
}

export default Helper;

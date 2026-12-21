import Phaser from "phaser";
import DogGuide from "./DogGuide";
import Hero from "./Hero";
import HorseRide from "./HorseRide";
import Inscription from "./Inscription";
import PairCamera from "./PairCamera";
import { HEROES } from "./heroes";
import { ART, SHEET_ART } from "./villageArt";
import { ITEMS, PLACES, pickStoneSpots } from "./places";
import { ART_SCALE, BASELINE, FONT, IS_CALM, LABEL_DEPTH } from "./sceneArt";
import { createMoves, framesOf, SHEETS } from "./sheets";

const GROUND_SCALE = 1.5;
const GROUNDS = Object.values(PLACES).map(({ ground }) => ground);

const HERO_SPEED = 200;
const RIDE_SPEED = 400;
// პერსონაჟის თავამდე სიმაღლე, როცა ცხენზე ზის.
const RIDER_HEIGHT = 138;

// რამდენ პიქსელზე უნდა მიუახლოვდეს პერსონაჟი საგანს, რომ სიტყვა წააწეროს,
// კარს, რომ გაიაროს, და ქვას, რომ წარწერა დაინახოს.
const MEET_DISTANCE = 24;

const STONE_BODY = { width: 50, height: 16 };

// კოშკიდან გადახედვა: რამდენ ხანს გრძელდება ასვლა (და ჩამოსვლა) და ზემოთ ყოფნა.
const CLIMB_TIME = 800;
const LOOK_TIME = 5000;

// ერთი ადგილი: სოფელი ან სახლი. რა დევს მასში, places.js-ის აღწერიდან ირკვევა.
class PlaceScene extends Phaser.Scene {
  constructor(place, pixelRatio, callbacks) {
    super(place.id);
    this.place = place;
    this.pixelRatio = pixelRatio;
    this.callbacks = callbacks;
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => this.callbacks.onError());

    // ნახატები ყველა ადგილისთვის საერთოა და ერთხელ იტვირთება.
    Object.entries({ ...ART, ...SHEET_ART }).forEach(([name, url]) => {
      if (this.textures.exists(name)) return;
      this.load.svg(name, url, { scale: GROUNDS.includes(name) ? GROUND_SCALE : ART_SCALE });
    });
  }

  create() {
    createMoves(this, ART_SCALE);
    this.readIds = new Set();
    this.found = new Set();
    this.isLooking = false;

    const { ground, size, scenery, walls, signs, items, doors, stoneSpots } = this.place;

    this.add.image(0, 0, ground).setOrigin(0).setScale(1 / GROUND_SCALE).setDepth(-1);

    this.obstacles = this.physics.add.staticGroup();
    scenery.forEach((thing) => this.addThing(thing.image, thing));
    walls.forEach((wall) => this.addObstacle(wall));
    signs.forEach((sign) => this.addSign(sign));
    this.items = items.map((item) => this.addItem(item));
    this.stones = stoneSpots ? ITEMS.map((item) => this.addStone(item)) : [];
    this.goals = [...this.items, ...doors];
    this.heroes = HEROES.map((description) => new Hero(this, description));
    this.physics.add.collider(this.heroes.map(({ sprite }) => sprite), this.obstacles);
    // თითო პერსონაჟი თითო ქვას კითხულობს.
    this.inscriptions = this.heroes.map(() => new Inscription(this));

    const itemOf = (id) => this.items.find((item) => item.id === id);
    this.horse = itemOf("horse") && new HorseRide(this, itemOf("horse"));
    this.dog = itemOf("dog") && new DogGuide(this, itemOf("dog"));

    this.physics.world.setBounds(0, 0, size.width, size.height);
    this.pairCamera = new PairCamera(this.cameras.main, this.heroes, size, this.pixelRatio);

    // POST_UPDATE-ზე პერსონაჟები უკვე ახალ ადგილზე არიან.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.horse?.update();
      if (!this.isLooking) this.pairCamera.update();
      this.heroes.forEach(({ id, x, y }) => this.callbacks.onMove(id, x, y));
    });

    if (stoneSpots) this.scatterStones();
    this.callbacks.onReady();
  }

  addObstacle({ x, y, body }) {
    const obstacle = this.add.zone(x, y - body.height / 2, body.width, body.height);
    this.obstacles.add(obstacle);
    return obstacle;
  }

  addPicture(image, { x, y, isFlat }) {
    const picture = SHEETS[image] ? this.add.sprite(x, y, framesOf(image), 0) : this.add.image(x, y, image);
    return picture
      .setOrigin(0.5, BASELINE)
      .setScale(1 / ART_SCALE)
      .setDepth(isFlat ? 0 : y);
  }

  addThing(image, thing) {
    this.addObstacle(thing);
    return this.addPicture(image, thing);
  }

  addSign({ text, x, y }) {
    this.add
      .text(x, y, text, {
        fontFamily: FONT,
        fontSize: "17px",
        color: "#4c3120",
        backgroundColor: "#f7ecd2",
        padding: { x: 9, y: 4 },
        resolution: ART_SCALE,
      })
      .setOrigin(0.5);
  }

  addItem(item) {
    const picture = this.addPicture(item.brokenImage ?? item.id, item);
    const obstacle = this.addObstacle(item);
    if (SHEETS[item.id]) this.playIdle(picture, `${item.id}-idle`);
    const top = item.y - picture.displayHeight * BASELINE;

    const marker = this.add
      .container(item.x, top - 20, [
        this.add.circle(0, 0, 18, 0xffffff).setStrokeStyle(3, 0x074173),
        this.add
          .text(0, 0, "?", { fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: "#074173", resolution: ART_SCALE })
          .setOrigin(0.5),
      ])
      .setDepth(LABEL_DEPTH);

    if (!IS_CALM) {
      this.tweens.add({ targets: marker, y: top - 30, duration: 700, ease: "Sine.easeInOut", yoyo: true, repeat: -1 });
    }

    // წაწერილი სიტყვა საგნის თავზე რჩება, რომ მოთამაშემ კიდევ დაინახოს.
    const label = this.add
      .text(item.x, this.labelY(item, picture), item.word, {
        fontFamily: FONT,
        fontSize: "24px",
        color: "#ffffff",
        stroke: "#1f3f63",
        strokeThickness: 6,
        padding: { x: 6, y: 8 },
        resolution: ART_SCALE,
      })
      .setOrigin(0.5, 1)
      .setDepth(LABEL_DEPTH)
      .setVisible(false);

    const added = { ...item, picture, obstacle, marker, label };
    this.hideUntilNeeded(added);
    return added;
  }

  // ვაშლი ხეზე კიდია და ცალკე არ ჩანს, სანამ ხეს სახელი არ აწერია.
  hideUntilNeeded({ requires, picture, obstacle, marker }) {
    picture.setVisible(!requires);
    marker.setVisible(!requires);
    obstacle.body.enable = !requires;
  }

  moveItem(item, { x, y }) {
    item.x = x;
    item.y = y;
    item.picture.setPosition(x, y).setDepth(item.isFlat ? 0 : y);
    item.label.setPosition(x, this.labelY(item, item.picture));
  }

  // სიტყვა საგნის თავზე ჩანს. ხიდზე კი პერსონაჟი დადის, ამიტომ იქ ქვემოთ წერია.
  labelY({ y, isFlat }, picture) {
    return isFlat ? y + 50 : y - picture.displayHeight * BASELINE;
  }

  addStone({ id, word }) {
    // ნამდვილ ადგილს scatterStones აძლევს.
    const stone = { id, word, x: 0, y: 0, body: STONE_BODY };
    return { ...stone, picture: this.addPicture("stone", stone), obstacle: this.addObstacle(stone) };
  }

  update(time, delta) {
    // ძაღლი კოშკიდან ყურებისასაც აგრძელებს გზას, თორემ ადგილზე ირბენდა.
    this.dog?.update(delta);
    if (this.isLooking) return;
    this.heroes.forEach((hero) => this.moveHero(hero));
    this.checkStones();
    this.heroes.forEach((hero) => this.checkGoals(hero));
  }

  moveHero(hero) {
    const isRiding = this.horse?.carries(hero);
    if (isRiding && !this.horse.isDrivenBy(hero)) return;
    const direction = this.pairCamera.keepInView(hero, hero.wantedDirection());
    hero.walk(direction, isRiding ? RIDE_SPEED : HERO_SPEED);
  }

  // დგომისას: სუნთქავს, თვალს ახამხამებს, კუდს აქნევს. თუ მოძრაობა შეზღუდულია, უბრალოდ დგას.
  playIdle(sprite, move) {
    if (sprite.anims.getName() === move) return;
    sprite.play(move);
    if (IS_CALM) sprite.stop();
  }

  // სიარული ან სირბილი. მოხვევისას ნაბიჯი იმავე კადრიდან გრძელდება, რომ ფეხები არ ახტეს.
  playStep(sprite, move) {
    const previous = sprite.anims.getName();
    if (previous === move) return;
    const startFrame = /walk|run/.test(previous) ? sprite.anims.currentFrame.index - 1 : 0;
    sprite.play({ key: move, startFrame });
  }

  // წარწერა მხოლოდ მანამ ჩანს, სანამ ვინმე ქვასთან დგას: სიტყვა უნდა დაიმახსოვროს.
  checkStones() {
    const reading = this.stones
      .map((stone) => ({ stone, readers: this.heroes.filter((hero) => hero.distanceTo(stone) < MEET_DISTANCE) }))
      .filter(({ readers }) => readers.length > 0);

    this.inscriptions.forEach((inscription, index) => {
      if (!reading[index]) {
        inscription.hide();
        return;
      }
      const { stone, readers } = reading[index];
      const heads = readers.map((hero) => hero.y - (this.horse?.carries(hero) ? RIDER_HEIGHT : hero.height));
      inscription.show(stone.word, stone.x, Math.min(stone.y - stone.picture.displayHeight, ...heads));
      this.readStone(stone.id);
    });
  }

  readStone(id) {
    if (this.readIds.has(id)) return;
    this.readIds.add(id);
    this.callbacks.onRead(id);
    this.dog?.chooseStone();
  }

  checkGoals(hero) {
    const isClose = (goal) => hero.distanceTo(goal) < MEET_DISTANCE;
    // ჯერ უსახელო საგნები და ღია კარი, მერე ისინი, ვისაც სახელი უკვე აწერია და რაღაც შეუძლია.
    const near =
      this.goals.find((goal) => this.isWaiting(goal) && isClose(goal)) ??
      this.items.find((item) => this.canAct(item, hero) && isClose(item));
    this.setNear(hero, near ? near.id : null);
  }

  isWaiting({ id, requires }) {
    return !this.found.has(id) && (!requires || this.found.has(requires));
  }

  canAct({ id, action }, hero) {
    return Boolean(action) && this.found.has(id) && !(id === "horse" && this.horse.carries(hero));
  }

  heroOf(heroId) {
    return this.heroes.find(({ id }) => id === heroId);
  }

  /** საგნის ღილაკი, რომელიც სახელის წაწერის შემდეგ ჩნდება. */
  act(heroId, id) {
    if (id === "tower") this.climbTower();
    if (id === "horse") this.horse.mount(this.heroOf(heroId));
  }

  dismount(heroId) {
    this.horse.dismount(this.heroOf(heroId));
  }

  // კამერა ისე შორდება, რომ მთელი სოფელი გამოჩნდეს, მერე კი უკან ბრუნდება.
  climbTower() {
    const time = IS_CALM ? 1 : CLIMB_TIME;

    this.releaseKeys();
    this.forgetNear();
    this.setLooking(true);
    this.pairCamera.showAll(time);

    this.time.delayedCall(time + LOOK_TIME, () => {
      this.pairCamera.goBack(time);
      this.time.delayedCall(time, () => {
        this.pairCamera.follow();
        this.setLooking(false);
      });
    });
  }

  setLooking(isLooking) {
    this.isLooking = isLooking;
    this.callbacks.onLook(isLooking);
  }

  setNear(hero, id) {
    if (id === hero.nearId) return;
    hero.nearId = id;
    this.callbacks.onNear(hero.id, id);
  }

  forgetNear() {
    this.heroes.forEach((hero) => this.setNear(hero, null));
  }

  releaseKeys() {
    this.input.keyboard.resetKeys();
    this.heroes.forEach((hero) => hero.release());
  }

  pause() {
    this.releaseKeys();
    this.scene.pause();
  }

  // პერსონაჟები სხვა ადგილას ერთად გადადიან. აქ კარს ვაშორებთ, რომ დაბრუნებისას
  // კარის ღილაკი მაშინვე არ გამოჩნდეს და მოქმედების კლავიშმა უკან არ გააბრუნოს.
  leave() {
    const { arrival } = this.place;
    this.releaseKeys();
    this.forgetNear();
    // ცხენი სახლში ვერ შედის და კართან, პერსონაჟების უკან გველოდება.
    if (this.horse?.riders.length) this.horse.leaveAt({ x: arrival.x - 95, y: arrival.y - 4 });
    this.heroes.forEach((hero) => hero.placeBesides(arrival));
  }

  setStick(heroId, direction) {
    this.heroOf(heroId).stick = direction;
  }

  /** @param {string} heroId - ვინ დააწერა სახელი: ძაღლი იმას გაჰყვება */
  markFound(id, heroId) {
    const item = this.items.find((candidate) => candidate.id === id);
    this.found.add(id);
    item.marker.setVisible(false);
    item.label.setVisible(true);

    if (item.brokenImage) this.repair(item);
    const fallen = this.items.find(({ requires }) => requires === id);
    if (fallen) this.dropItem(fallen);
    if (id === "dog") {
      this.dog.start(this.heroOf(heroId));
      this.callbacks.onItemMove(id, null);
    }
  }

  repair({ id, picture, obstacle }) {
    picture.setTexture(id);
    obstacle.body.enable = false;
    if (!IS_CALM) this.tweens.add({ targets: picture, alpha: { from: 0.2, to: 1 }, duration: 700 });
    // გაღმა დარჩენილ ქვებამდე გზა ახლა გაიხსნა.
    this.dog?.chooseStone();
  }

  // ვაშლი ხიდან ვარდება და მიგორავს, ვედრო კი ჭიდან გადმოდის. დაბრკოლება არ ხდება:
  // პერსონაჟი შეიძლება სწორედ იქ იდგას.
  dropItem(item) {
    const { x, y, fall, picture, marker } = item;
    picture.setVisible(true);
    if (IS_CALM) {
      marker.setVisible(true);
      return;
    }
    picture.setPosition(x + fall.x, y + fall.y);
    this.tweens.add({ targets: picture, y, duration: 900, ease: "Bounce.easeOut" });
    this.tweens.add({
      targets: picture,
      x,
      angle: fall.angle,
      delay: fall.delay,
      duration: 900,
      ease: "Sine.easeOut",
      // სწრაფმა მოთამაშემ სახელი შეიძლება მანამდე დააწეროს, სანამ საგანი გაჩერდება.
      onComplete: () => marker.setVisible(this.isWaiting(item)),
    });
  }

  scatterStones() {
    const spots = pickStoneSpots();
    this.stones.forEach((stone) => {
      const { x, y } = spots.find(({ id }) => id === stone.id);
      stone.x = x;
      stone.y = y;
      stone.picture.setPosition(x, y).setDepth(y);
      stone.obstacle.body.reset(x, y - STONE_BODY.height / 2);
    });
    this.callbacks.onScatter(spots);
  }

  reset() {
    if (this.stones.length) this.scatterStones();
    this.forgetNear();
    this.found.clear();
    this.readIds.clear();
    this.dog?.stop();
    this.horse?.reset();
    this.items.forEach((item) => {
      this.moveItem(item, this.place.items.find(({ id }) => id === item.id));
      if (item.brokenImage) item.picture.setTexture(item.brokenImage);
      item.label.setVisible(false);
      this.hideUntilNeeded(item);
    });
    this.heroes.forEach((hero) => hero.placeBesides(this.place.heroStart));
  }
}

export default PlaceScene;

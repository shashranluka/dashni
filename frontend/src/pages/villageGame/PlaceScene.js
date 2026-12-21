import Phaser from "phaser";
import DogGuide from "./DogGuide";
import HorseRide from "./HorseRide";
import { ART, SHEET_ART } from "./villageArt";
import { ITEMS, PLACES, pickStoneSpots } from "./places";
import { ART_SCALE, BASELINE, IS_CALM } from "./sceneArt";
import { createMoves, framesOf, HERO_VIEWS, SHEETS } from "./sheets";

const GROUND_SCALE = 1.5;
const GROUNDS = Object.values(PLACES).map(({ ground }) => ground);

const HERO_SPEED = 200;
const RIDE_SPEED = 400;
// პერსონაჟის თავამდე სიმაღლე, როცა ცხენზე ზის.
const RIDER_HEIGHT = 138;
const HERO_BODY = { width: 26, height: 14 };

// რამდენ პიქსელზე უნდა მიუახლოვდეს პერსონაჟი საგანს, რომ სიტყვა წააწეროს,
// კარს, რომ გაიაროს, და ქვას, რომ წარწერა დაინახოს.
const MEET_DISTANCE = 24;

const STONE_BODY = { width: 50, height: 16 };

// ქვის წარწერა გადიდებულ დაფაზე ჩნდება, ქვისა და პერსონაჟის თავს ზემოთ:
// თვითონ ქვაზე რომ ეწეროს, წინ მდგომი პერსონაჟი დაფარავდა.
const INSCRIPTION = { height: 58, padding: 22, gap: 10, radius: 16 };

// წარწერები და ნიშნები ყოველთვის ყველაფრის ზემოთ ჩანს.
const LABEL_DEPTH = 10000;

// კოშკიდან გადახედვა: რამდენ ხანს გრძელდება ასვლა (და ჩამოსვლა) და ზემოთ ყოფნა.
const CLIMB_TIME = 800;
const LOOK_TIME = 5000;

const FONT = '"ICL Symbol", sans-serif';

const { KeyCodes } = Phaser.Input.Keyboard;

const NO_DIRECTION = { up: false, down: false, left: false, right: false };

// ერთი ადგილი: სოფელი ან სახლი. რა დევს მასში, places.js-ის აღწერიდან ირკვევა.
class PlaceScene extends Phaser.Scene {
  constructor(place, pixelRatio, { onReady, onMove, onScatter, onRead, onNear, onItemMove, onLook, onError }) {
    super(place.id);
    this.place = place;
    this.pixelRatio = pixelRatio;
    this.callbacks = { onReady, onMove, onScatter, onRead, onNear, onItemMove, onLook, onError };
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
    this.touch = { ...NO_DIRECTION };
    this.nearId = null;
    this.readId = null;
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
    this.addInscription();

    this.addHero();
    this.addKeys();

    const itemOf = (id) => this.items.find((item) => item.id === id);
    this.horse = itemOf("horse") && new HorseRide(this, itemOf("horse"));
    this.dog = itemOf("dog") && new DogGuide(this, itemOf("dog"));

    this.physics.world.setBounds(0, 0, size.width, size.height);
    // canvas ეკრანის ნამდვილ პიქსელებშია, რუკა კი CSS პიქსელებში.
    this.cameras.main.setZoom(this.pixelRatio);
    this.followHero();

    // POST_UPDATE-ზე პერსონაჟი უკვე ახალ ადგილზეა.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.horse?.update();
      this.callbacks.onMove(this.hero.x, this.hero.y);
    });

    if (stoneSpots) this.scatterStones();
    this.callbacks.onReady();
  }

  followHero() {
    const { width, height } = this.place.size;
    this.cameras.main.setBounds(0, 0, width, height).startFollow(this.hero, false, 0.12, 0.12);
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

  addInscription() {
    this.inscriptionBoard = this.add.graphics();
    this.inscriptionText = this.add
      .text(0, 0, "", {
        fontFamily: FONT,
        fontSize: "32px",
        color: "#2b2c32",
        padding: { x: 4, y: 8 },
        resolution: ART_SCALE,
      })
      .setOrigin(0.5);
    this.inscription = this.add
      .container(0, 0, [this.inscriptionBoard, this.inscriptionText])
      .setDepth(LABEL_DEPTH + 1)
      .setVisible(false);
  }

  addHero() {
    const { x, y } = this.place.heroStart;
    this.hero = this.physics.add
      .sprite(x, y, framesOf("hero"), 0)
      .setOrigin(0.5, BASELINE)
      .setScale(1 / ART_SCALE)
      .setDepth(y)
      .setCollideWorldBounds(true);

    // body-ის ზომა ნახატის საკუთარ პიქსელებში იზომება, ამიტომ ART_SCALE-ზე მრავლდება.
    this.hero.body
      .setSize(HERO_BODY.width * ART_SCALE, HERO_BODY.height * ART_SCALE, false)
      .setOffset(
        ((SHEETS.hero.width - HERO_BODY.width) / 2) * ART_SCALE,
        (SHEETS.hero.height * BASELINE - HERO_BODY.height) * ART_SCALE,
      );

    this.heroView = HERO_VIEWS[0];
    this.physics.add.collider(this.hero, this.obstacles);
  }

  addKeys() {
    const { keyboard } = this.input;
    // ისრები გვერდს აღარ აგორებს. სხვა კლავიშებს ბრაუზერს არ ვართმევთ,
    // თორემ სიტყვის წერისას Space ღილაკს ვეღარ დააჭერდა.
    this.arrows = keyboard.addKeys({
      up: KeyCodes.UP,
      down: KeyCodes.DOWN,
      left: KeyCodes.LEFT,
      right: KeyCodes.RIGHT,
    });
    this.letters = keyboard.addKeys({ up: KeyCodes.W, down: KeyCodes.S, left: KeyCodes.A, right: KeyCodes.D }, false);
  }

  update(time, delta) {
    // ძაღლი კოშკიდან ყურებისასაც აგრძელებს გზას, თორემ ადგილზე ირბენდა.
    this.dog?.update(delta);
    if (this.isLooking) return;
    this.moveHero();
    this.checkStones();
    this.checkGoals();
  }

  isPressed(direction) {
    return this.arrows[direction].isDown || this.letters[direction].isDown || this.touch[direction];
  }

  moveHero() {
    const dx = Number(this.isPressed("right")) - Number(this.isPressed("left"));
    const dy = Number(this.isPressed("down")) - Number(this.isPressed("up"));

    if (dx === 0 && dy === 0) {
      this.stopHero();
      return;
    }

    // setLength იმისთვის, რომ დიაგონალზე სიარული უფრო სწრაფი არ გამოვიდეს.
    this.hero.body.velocity.set(dx, dy).setLength(this.horse?.isRiding ? RIDE_SPEED : HERO_SPEED);

    const view = [dx !== 0 && "side", dy !== 0 && (dy < 0 ? "up" : "down")].filter(Boolean).join("-");
    this.heroView = view;
    this.hero.setFlipX(dx < 0);
    this.playStep(this.hero, `hero-walk-${view}`);
    // ვინც უფრო დაბლა დგას, ის უფრო ახლოსაა და წინ უნდა დაიხატოს.
    this.hero.setDepth(this.hero.y);
  }

  stopHero() {
    this.hero.setVelocity(0);
    this.playIdle(this.hero, `hero-idle-${this.heroView}`);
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

  // წარწერა მხოლოდ მანამ ჩანს, სანამ პერსონაჟი ქვასთან დგას: სიტყვა უნდა დაიმახსოვროს.
  checkStones() {
    const stone = this.stones.find((candidate) => this.distanceTo(candidate) < MEET_DISTANCE);
    const readId = stone ? stone.id : null;
    if (readId !== this.readId) {
      this.readId = readId;
      this.inscription.setVisible(Boolean(stone));
      if (stone) {
        this.writeInscription(stone.word);
        this.readStone(stone.id);
      }
    }
    if (!stone) return;

    const heroHeight = this.horse?.isRiding ? RIDER_HEIGHT : this.hero.displayHeight;
    const top = Math.min(stone.y - stone.picture.displayHeight, this.hero.y - heroHeight);
    // რუკის კიდესთან და ვიწრო ეკრანზე დაფა ხილულ ნაწილს არ უნდა გასცდეს.
    const { left, right, top: viewTop } = this.cameras.main.worldView;
    const { height, padding, gap } = INSCRIPTION;
    const halfWidth = this.inscriptionText.width / 2 + padding + gap;
    this.inscription.setPosition(
      Phaser.Math.Clamp(stone.x, left + halfWidth, right - halfWidth),
      Math.max(top - gap, viewTop + height + gap) - height / 2,
    );
  }

  readStone(id) {
    if (this.readIds.has(id)) return;
    this.readIds.add(id);
    this.callbacks.onRead(id);
    this.dog?.chooseStone();
  }

  writeInscription(word) {
    this.inscriptionText.setText(word);
    const { height, padding, radius } = INSCRIPTION;
    const width = this.inscriptionText.width + padding * 2;
    const board = [-width / 2, -height / 2, width, height, radius];
    this.inscriptionBoard
      .clear()
      .fillStyle(0xd9d5cb)
      .fillRoundedRect(...board)
      .lineStyle(4, 0x6f6d69)
      .strokeRoundedRect(...board);
  }

  checkGoals() {
    const isClose = (goal) => this.distanceTo(goal) < MEET_DISTANCE;
    // ჯერ უსახელო საგნები და ღია კარი, მერე ისინი, ვისაც სახელი უკვე აწერია და რაღაც შეუძლია.
    const near =
      this.goals.find((goal) => this.isWaiting(goal) && isClose(goal)) ??
      this.items.find((item) => this.canAct(item) && isClose(item));
    this.setNear(near ? near.id : null);
  }

  isWaiting({ id, requires }) {
    return !this.found.has(id) && (!requires || this.found.has(requires));
  }

  canAct({ id, action }) {
    return Boolean(action) && this.found.has(id) && !(id === "horse" && this.horse.isRiding);
  }

  /** საგნის ღილაკი, რომელიც სახელის წაწერის შემდეგ ჩნდება. */
  act(id) {
    if (id === "tower") this.climbTower();
    if (id === "horse") this.horse.mount();
  }

  dismount() {
    this.horse.dismount(this.hero);
  }

  // კამერა ისე შორდება, რომ მთელი სოფელი გამოჩნდეს, მერე კი უკან ბრუნდება.
  climbTower() {
    const camera = this.cameras.main;
    const { width, height } = this.place.size;
    const time = IS_CALM ? 1 : CLIMB_TIME;

    this.releaseKeys();
    this.setNear(null);
    this.setLooking(true);
    camera.stopFollow().removeBounds();
    camera.pan(width / 2, height / 2, time, "Sine.easeInOut");
    camera.zoomTo(Math.min(camera.width / width, camera.height / height), time, "Sine.easeInOut");

    this.time.delayedCall(time + LOOK_TIME, () => {
      // რუკის კიდესთან კამერა პერსონაჟს ცენტრში ვერ დააყენებს, ამიტომ იქ ვბრუნდებით, სადაც მართლა დადგება.
      const halfWidth = camera.width / this.pixelRatio / 2;
      const halfHeight = camera.height / this.pixelRatio / 2;
      const x = Phaser.Math.Clamp(this.hero.x, halfWidth, width - halfWidth);
      const y = Phaser.Math.Clamp(this.hero.y, halfHeight, height - halfHeight);
      camera.pan(x, y, time, "Sine.easeInOut");
      camera.zoomTo(this.pixelRatio, time, "Sine.easeInOut");
      this.time.delayedCall(time, () => {
        this.followHero();
        this.setLooking(false);
      });
    });
  }

  setLooking(isLooking) {
    this.isLooking = isLooking;
    this.callbacks.onLook(isLooking);
  }

  setNear(id) {
    if (id === this.nearId) return;
    this.nearId = id;
    this.callbacks.onNear(id);
  }

  distanceTo({ x, y, body }) {
    const dx = Math.max(Math.abs(this.hero.x - x) - (body.width + HERO_BODY.width) / 2, 0);
    const dy = Math.max(y - body.height - this.hero.y, this.hero.y - HERO_BODY.height - y, 0);
    return Math.hypot(dx, dy);
  }

  releaseKeys() {
    this.touch = { ...NO_DIRECTION };
    this.input.keyboard.resetKeys();
    this.stopHero();
  }

  pause() {
    this.releaseKeys();
    this.scene.pause();
  }

  // პერსონაჟი სხვა ადგილას გადადის. აქ კარს ვაშორებთ, რომ დაბრუნებისას
  // კარის ღილაკი მაშინვე არ გამოჩნდეს და Enter-მა უკან არ გააბრუნოს.
  leave() {
    const { arrival } = this.place;
    this.releaseKeys();
    this.setNear(null);
    this.placeHero(arrival);
    // ცხენი სახლში ვერ შედის და კართან გველოდება.
    if (this.horse?.isRiding) this.horse.dismount({ x: arrival.x - 90, y: arrival.y + 10 });
  }

  placeHero({ x, y }) {
    this.heroView = HERO_VIEWS[0];
    this.hero.setFlipX(false).setDepth(y);
    this.hero.body.reset(x, y);
  }

  setDirection(direction, pressed) {
    this.touch[direction] = pressed;
  }

  markFound(id) {
    const item = this.items.find((candidate) => candidate.id === id);
    this.found.add(id);
    item.marker.setVisible(false);
    item.label.setVisible(true);

    if (item.brokenImage) this.repair(item);
    const fallen = this.items.find(({ requires }) => requires === id);
    if (fallen) this.dropItem(fallen);
    if (id === "dog") {
      this.dog.start();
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
    this.setNear(null);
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
    this.placeHero(this.place.heroStart);
  }
}

export default PlaceScene;

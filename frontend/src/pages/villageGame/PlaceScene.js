import Phaser from "phaser";
import BridgeWork from "./BridgeWork";
import Building from "./Building";
import DairyWork from "./DairyWork";
import Flock from "./Flock";
import FollowCamera from "./FollowCamera";
import Helper from "./Helper";
import { HELPERS } from "./helpers";
import Hero from "./Hero";
import HorseRide from "./HorseRide";
import Inscription from "./Inscription";
import { ART, groundPart, SHEET_ART } from "./villageArt";
import { createPathField } from "./pathField";
import { pickStoneSpots } from "./regions";
import { ART_SCALE, BASELINE, CLOUD_DEPTH, FONT, IS_CALM, LABEL_DEPTH } from "./sceneArt";
import { createMoves, framesOf, SHEETS } from "./sheets";
import Steering from "./Steering";

const GROUND_SCALE = 1.5;

const HERO_SPEED = 200;
const RIDE_SPEED = 400;
// ცხენს მორი მძიმედ მიაქვს.
const PULL_SPEED = 260;
// პერსონაჟის თავამდე სიმაღლე, როცა ცხენზე ზის.
const RIDER_HEIGHT = 138;

// რამდენ პიქსელზე უნდა მიუახლოვდეს პერსონაჟი საგანს, რომ სიტყვა წააწეროს,
// კარს, რომ გაიაროს, და ქვას, რომ წარწერა დაინახოს.
const MEET_DISTANCE = 24;

const STILL = { x: 0, y: 0 };

const STONE_BODY = { width: 50, height: 16 };

// ერთი ადგილი: ბარი, მთა ან სახლი. რა დევს მასში, მისი რუკის ფაილიდან ირკვევა.
class PlaceScene extends Phaser.Scene {
  constructor(place, region, pixelRatio, cameraChoice, callbacks) {
    super(place.id);
    this.place = place;
    this.region = region;
    this.pixelRatio = pixelRatio;
    this.cameraChoice = cameraChoice;
    this.callbacks = callbacks;
    this.groundName = `ground-${place.id}`;
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => this.callbacks.onError());
    this.load.svg(this.groundName, groundPart(this.place), { scale: GROUND_SCALE });

    // საგნების ნახატები არჩეული მხარის ყველა ადგილისთვის საერთოა და ერთხელ იტვირთება.
    const { hero, items, jobs, places } = this.region;
    const names = [
      hero.id,
      "stone",
      ...items.flatMap(({ id, brokenImage = id, extraImages = [] }) => [id, brokenImage, ...extraImages]),
      ...places.flatMap(({ scenery }) => scenery.map(({ image }) => image)),
      ...jobs.flatMap(({ id, image = id, extraImages = [] }) => [image, ...extraImages]),
    ];
    new Set(names).forEach((name) => {
      if (!this.textures.exists(name)) this.load.svg(name, SHEET_ART[name] ?? ART[name], { scale: ART_SCALE });
    });
  }

  create() {
    createMoves(this, ART_SCALE);
    this.readIds = new Set();
    // რაც უკვე მოხდა: საგნები, რომლებსაც სახელი აწერია, და საქმეები, რომლებიც დასრულდა:
    // milking, ძროხის მოწველა, churning, რძის დღვება, felling, ხის მოჭრა, herding, ცხვრების
    // შერეკვა, quarrying, ქვის მომტვრევა, და site, tower, lowtower, სახლისა და კოშკების აშენება.
    this.done = new Set();
    this.nearId = null;

    const { size, view, scenery, walls = [], signs = [], items, jobs = [], doors, stoneSpots } = this.place;

    this.add
      .image(view.x, view.y, this.groundName)
      .setOrigin(0)
      .setScale(1 / GROUND_SCALE)
      .setDepth(-1);

    this.obstacles = this.physics.add.staticGroup();
    scenery.forEach((thing) => this.addThing(thing.image, thing));
    walls.forEach((wall) => this.addObstacle(wall));
    signs.forEach((sign) => this.addSign(sign));
    const { stones, free } = stoneSpots ? pickStoneSpots(stoneSpots, this.region.items) : { stones: [], free: [] };
    this.items = items.map((item) => this.addItem(item.isHidden ? { ...item, ...free.shift() } : item));
    this.jobs = jobs.map((job) => this.addJob(job));
    this.stones = stones.map((stone) => this.addStone(stone));
    this.goals = [...this.items, ...doors];
    this.hero = new Hero(this, this.region.hero);
    this.physics.add.collider(this.hero.sprite, this.obstacles);
    this.inscription = new Inscription(this);

    // დამხმარეებს ერთი მართვა აქვთ: ის მოქმედებს, რომელიც მოთამაშემ აირჩია.
    this.helperSteering = new Steering(this, HELPERS[0].keys, false);
    this.helpers = HELPERS.flatMap((description) =>
      this.items
        .filter(({ id }) => id === description.id)
        .map((item) => new Helper(this, item, description, this.helperSteering)),
    );
    this.helper = null;
    const horse = this.helpers.find(({ id }) => id === "horse");
    this.horse = horse ? new HorseRide(this, horse) : null;
    this.works = [
      ...(this.find("barn") ? [new DairyWork(this)] : []),
      ...(this.find("bridge") ? [new BridgeWork(this)] : []),
      ...(this.find("fold") ? [new Flock(this)] : []),
      ...(this.find("site") ? [new Building(this)] : []),
    ];

    this.physics.world.setBounds(0, 0, size.width, size.height);
    this.camera = new FollowCamera(this.cameras.main, this.hero, this.place, this.pixelRatio, this.cameraChoice);

    // POST_UPDATE-ზე პერსონაჟი უკვე ახალ ადგილზეა.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.hero.settle(this.place.area);
      this.helper?.settle();
      this.horse?.update();
      this.works.forEach((work) => work.settle());
      this.camera.update(this.helper?.isWatched && !this.helper.isRidden ? this.helper.item : null);
    });

    this.callbacks.onReady();
  }

  /** საგანი ან საქმე; undefined, თუ ამ ადგილას არ არის. */
  find(name) {
    return [...this.items, ...this.jobs].find(({ id }) => id === name);
  }

  addObstacle({ x, y, body }) {
    const obstacle = this.add.zone(x, y - body.height / 2, body.width, body.height);
    this.obstacles.add(obstacle);
    return obstacle;
  }

  /** გზა ნებისმიერი ადგილიდან target-მდე: ხეებს, ქვებსა და მდინარეს უვლის. */
  findWay(target) {
    const bodies = this.obstacles.getChildren().map(({ body }) => body).filter(({ enable }) => enable);
    return createPathField(this.place, bodies, target);
  }

  /** ამ წერტილზე დგომა შეიძლება: სავალ ადგილზეა და დაბრკოლება არ არის. */
  isFree({ x, y }) {
    const isBlocked = ({ body }) => body.enable && x > body.left && x < body.right && y > body.top && y < body.bottom;
    return this.place.area.contains({ x, y }) && !this.obstacles.getChildren().some(isBlocked);
  }

  addPicture(image, { x, y, body, isFlat, isOpen }) {
    const picture = SHEETS[image] ? this.add.sprite(x, y, framesOf(image), 0) : this.add.image(x, y, image);
    return picture
      .setOrigin(0.5, BASELINE)
      .setScale(1 / ART_SCALE)
      .setDepth(isFlat ? 0 : y - (isOpen ? body.height : 0));
  }

  addThing(image, thing) {
    if (thing.body) this.addObstacle(thing);
    const picture = this.addPicture(image, thing);
    if (thing.drift) this.drift(picture, thing);
  }

  // ღრუბელი ყველაფერს ზემოდან უვლის და ნელა მიდი-მოდის.
  drift(cloud, { x, drift }) {
    cloud.setDepth(CLOUD_DEPTH).setAlpha(0.8);
    if (IS_CALM) return;
    this.tweens.add({ targets: cloud, x: x + drift, duration: drift * 150, ease: "Sine.easeInOut", yoyo: true, repeat: -1 });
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

    const question = this.add
      .text(0, 0, "?", { fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: "#074173", resolution: ART_SCALE })
      .setOrigin(0.5);
    const marker = this.addBubble(item.x, top - 20, question);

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

  addJob(job) {
    const added = { ...job, picture: this.addPicture(job.image ?? job.id, job), obstacle: this.addObstacle(job) };
    this.hideUntilNeeded(added);
    return added;
  }

  // მრგვალი ნიშანი საგნის თავზე: მოთამაშეს ეუბნება, რომ აქ რაღაცის გაკეთება შეუძლია.
  addBubble(x, y, content) {
    const bubble = this.add
      .container(x, y, [this.add.circle(0, 0, 18, 0xffffff).setStrokeStyle(3, 0x074173), content])
      .setDepth(LABEL_DEPTH);
    if (!IS_CALM) {
      this.tweens.add({ targets: bubble, y: y - 10, duration: 700, ease: "Sine.easeInOut", yoyo: true, repeat: -1 });
    }
    return bubble;
  }

  // ვაშლი ხეზე კიდია და ცალკე არ ჩანს, სანამ ხეს სახელი არ აწერია.
  hideUntilNeeded({ requires, picture, obstacle, marker }) {
    picture.setVisible(!requires);
    marker?.setVisible(!requires);
    obstacle.body.enable = !requires;
  }

  moveItem(item, { x, y }) {
    item.x = x;
    item.y = y;
    item.picture.setPosition(x, y).setDepth(y);
    item.label?.setPosition(x, this.labelY(item, item.picture));
  }

  // სიტყვა საგნის თავზე ჩანს. ხიდზე კი პერსონაჟი დადის, ამიტომ იქ ქვემოთ წერია.
  labelY({ y, isFlat }, picture) {
    return isFlat ? y + 50 : y - picture.displayHeight * BASELINE;
  }

  addStone(spot) {
    const stone = { ...spot, body: STONE_BODY };
    this.addObstacle(stone);
    return { ...stone, picture: this.addPicture("stone", stone) };
  }

  update(time, delta) {
    this.helper?.update(delta);
    this.works.forEach((work) => work.update?.(delta));
    this.hero.walk(this.wantedDirection(), this.heroSpeed());
    this.checkStones();
    this.checkGoals();
  }

  // პერსონაჟი ცულს ან უროს იქნევს და ადგილიდან ვერ დაიძვრის.
  get isBusy() {
    return this.works.some((work) => work.isBusy);
  }

  heroSpeed() {
    if (!this.horse?.isRidden) return HERO_SPEED;
    return this.works.some(({ isPulling }) => isPulling) ? PULL_SPEED : RIDE_SPEED;
  }

  // საით მიდის პერსონაჟი. თუ დამხმარე ცხენზე ზის, მას ცხენის მართვაც მიჰყავს.
  wantedDirection() {
    if (this.isBusy) return STILL;
    const direction = this.hero.steering.direction();
    const isStill = !direction.x && !direction.y;
    return isStill && this.helper?.isRidden ? this.helperSteering.direction() : direction;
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

  // წარწერა მხოლოდ მანამ ჩანს, სანამ ქვასთან ვდგავართ: სიტყვა უნდა დაიმახსოვროს.
  checkStones() {
    const { hero } = this;
    const stone = this.stones.find((candidate) => hero.distanceTo(candidate) < MEET_DISTANCE);
    if (!stone) {
      this.inscription.hide();
      return;
    }
    const head = hero.y - (this.horse?.isRidden ? RIDER_HEIGHT : hero.height);
    this.inscription.show(stone.word, stone.x, Math.min(stone.y - stone.picture.displayHeight, head));
    this.readStone(stone.id);
    this.helper?.endSearch(stone.id);
  }

  readStone(id) {
    if (this.readIds.has(id)) return;
    this.readIds.add(id);
    this.callbacks.onRead(id);
  }

  checkGoals() {
    if (this.isBusy) {
      this.setNear(null);
      return;
    }
    const isClose = (goal) => this.hero.distanceTo(goal) < MEET_DISTANCE;
    const able = [...this.items, ...this.jobs].filter((goal) => this.canAct(goal) && isClose(goal));
    // ჯერ უსახელო საგნები და ღია კარი, მერე საქმეები. ცხენზე შეჯდომა ბოლოა: მორის მისაბმელად
    // ან ხიდზე დასადებად ის ხშირად გვერდით დგას.
    const near =
      this.goals.find((goal) => this.isWaiting(goal) && isClose(goal)) ??
      able.find(({ id }) => id !== "horse") ??
      able[0];
    this.setNear(near ? near.id : null);
  }

  isWaiting({ id, requires }) {
    return !this.done.has(id) && (!requires || this.done.has(requires));
  }

  // ცხენზე მჯდომი მხოლოდ ჩამოხტომას ახერხებს.
  canAct({ id, action }) {
    if (!action) return false;
    if (id === "horse") return this.done.has(id) && !this.horse.isRidden;
    return Boolean(this.workOn(id));
  }

  // საქმე, რომელშიც ამ საგანთან ახლა რაღაცის გაკეთება შეიძლება.
  workOn(id) {
    return this.works.find((work) => work.canAct?.(id));
  }

  /** რასაც პერსონაჟი აკეთებს: ცხენზე ჯდება, კასრს იღებს, ხეს ჭრის. */
  act(id) {
    if (id === "horse") this.horse.mount();
    else this.workOn(id).act(id);
  }

  // საქმე დასრულდა: ჩნდება ის, რაც მას ელოდებოდა.
  finish(job) {
    this.done.add(job);
    this.callbacks.onFinish(job);
    [...this.items, ...this.jobs].filter(({ requires }) => requires === job).forEach(({ picture, marker }) => {
      picture.setVisible(true);
      marker?.setVisible(true);
      if (IS_CALM) return;
      this.tweens.add({ targets: picture, scale: 1.25 / ART_SCALE, duration: 160, ease: "Sine.easeOut", yoyo: true });
    });
  }

  dismount() {
    this.horse.dismount();
  }

  /** ირჩევს, რომელი ცხოველი ეხმარება პერსონაჟს. წინა იქ რჩება, სადაც დგას. */
  setHelper(id) {
    this.helper?.leave();
    this.helper = this.helpers.find((helper) => helper.id === id);
  }

  callHelper() {
    this.helper.come();
  }

  /** დამხმარე პერსონაჟს იმ ქვასთან მიჰყავს, რომელზეც ამ საგნის სიტყვა წერია. */
  searchStone(itemId) {
    this.helper.search(this.stones.find(({ id }) => id === itemId));
  }

  /** სად არის ახლა ყველაფერი: რუკისთვის. რაც ჯერ არ გამოჩენილა ან საპოვნელია, იქ არ ხვდება. */
  survey() {
    const isShown = ({ isHidden, picture }) => !isHidden && picture.visible;
    const spotOf = ({ id, x, y }) => ({ id, x, y });
    return {
      hero: spotOf(this.hero),
      items: this.items.filter(isShown).map(spotOf),
      jobs: this.jobs.filter(isShown).map((job) => ({ ...spotOf(job), image: job.image ?? job.id })),
      stones: this.stones.map(spotOf),
    };
  }

  setNear(id) {
    if (id === this.nearId) return;
    this.nearId = id;
    this.callbacks.onNear(id);
  }

  releaseKeys() {
    this.hero.release();
    this.helperSteering.release();
  }

  pause() {
    this.releaseKeys();
    this.scene.pause();
  }

  // პერსონაჟი სხვა ადგილას გადადის. აქ კარს ვაშორებთ, რომ დაბრუნებისას კარის ღილაკი
  // მაშინვე არ გამოჩნდეს და მოქმედების კლავიშმა უკან არ გააბრუნოს.
  leave() {
    const { arrival } = this.place;
    this.releaseKeys();
    this.helper?.stop();
    this.setNear(null);
    // ცხენი სახლში ვერ შედის და კართან, პერსონაჟის უკან გველოდება.
    if (this.horse?.isRidden) this.horse.leaveAt({ x: arrival.x - 95, y: arrival.y - 4 });
    this.hero.place(arrival);
  }

  /** სანამ ადგილი პირველად იხსნება, კამერა ჯერ არ არის. */
  zoomBy(factor) {
    this.camera?.zoomBy(factor);
  }

  setStick(direction) {
    this.hero.steering.stick = direction;
  }

  setHelperStick(direction) {
    this.helperSteering.stick = direction;
  }

  markFound(id) {
    const item = this.items.find((candidate) => candidate.id === id);
    this.done.add(id);
    this.helper?.endSearch(id);
    item.marker.setVisible(false);
    item.label.setVisible(true);

    const fallen = this.items.find(({ requires }) => requires === id);
    if (fallen) this.dropItem(fallen);
    this.works.forEach((work) => work.named(id));
    // დამხმარე პერსონაჟს გზას აღარ უღობავს.
    if (this.helpers.some((helper) => helper.id === id)) item.obstacle.body.enable = false;
  }

  repair({ id, picture, obstacle }) {
    picture.setTexture(id);
    obstacle.body.enable = false;
  }

  // ვაშლი ხიდან ვარდება და მიგორავს. დაბრკოლება არ ხდება: პერსონაჟი შეიძლება
  // სწორედ იქ იდგას.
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
      angle: 360,
      delay: 500,
      duration: 900,
      ease: "Sine.easeOut",
      // სწრაფმა მოთამაშემ სახელი შეიძლება მანამდე დააწეროს, სანამ საგანი გაჩერდება.
      onComplete: () => marker.setVisible(this.isWaiting(item)),
    });
  }
}

export default PlaceScene;

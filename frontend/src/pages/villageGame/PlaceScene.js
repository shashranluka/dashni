import Phaser from "phaser";
import { isBridgeMended, rememberBridge } from "./bridgeMemory";
import Building from "./Building";
import Carpentry from "./Carpentry";
import Cheesery from "./Cheesery";
import DairyWork from "./DairyWork";
import Flock from "./Flock";
import FollowCamera from "./FollowCamera";
import Helper from "./Helper";
import { HELPERS } from "./helpers";
import Hero, { HERO_SPEED } from "./Hero";
import HorseRide from "./HorseRide";
import Inscription from "./Inscription";
import Mudflow from "./Mudflow";
import Rain from "./Rain";
import { ART, groundPart, SHEET_ART } from "./villageArt";
import { createPathField } from "./pathField";
import { pickStoneSpots } from "./regions";
import Reins from "./Reins";
import RoadClearing from "./RoadClearing";
import RugWork from "./RugWork";
import { ART_SCALE, BASELINE, CLOUD_DEPTH, FONT, IS_CALM, LABEL_DEPTH } from "./sceneArt";
import { createMoves, framesOf, SHEETS } from "./sheets";
import Slating from "./Slating";
import Steering from "./Steering";
import TeamBridge from "./TeamBridge";
import Tow from "./Tow";
import Woodcutter from "./Woodcutter";

const GROUND_SCALE = 1.5;

const RIDE_SPEED = 400;
// ცხენს მორი ან ძელები მძიმედ მიაქვს.
const PULL_SPEED = 260;

// რამდენ პიქსელზე უნდა მიუახლოვდეს პერსონაჟი საგანს, რომ სიტყვა წააწეროს,
// კარს, რომ გაიაროს, და ქვას, რომ წარწერა დაინახოს.
const MEET_DISTANCE = 24;

// ამ მანძილიდან სწვდება პერსონაჟი ცხენის აღვირს.
const REINS_REACH = 125;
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
      ...[...items, ...jobs].flatMap(({ cleared, mendedImage, partner }) =>
        [cleared?.image, mendedImage, partner?.id].filter(Boolean),
      ),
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
    // milking, მოწველა, churning, რძის დღვება, cheesemaking, ყველის ამოყვანა, herding, ცხვრების
    // შერეკვა, quarrying, ქვის მომტვრევა, clearing, ზვავის გაწმენდა, pass, უღელტეხილის გახსნა,
    // lowbridge-mended, ბარის ხიდის შეკეთება, rain-over, წვიმის გადაღება, flooding, ღვარცოფის
    // ჩამოსვლა, unravelling, ფარდაგის დარღვევა, და იმის id, რაც მოიჭრა, დაითალა ან აშენდა:
    // lowtimber1, beams1, walls, battens, site.
    this.done = new Set();
    this.nearId = null;
    this.nearAction = null;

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
    this.tow = horse ? new Tow(this) : null;
    this.reins = horse ? new Reins(this, this.horse) : null;
    this.reinsState = null;
    const building = this.find("site") ? new Building(this) : null;
    this.slating = building ? new Slating(this, building) : null;
    this.rugWork = this.find("rug") ? new RugWork(this) : null;
    const flock = this.find("fold") ? new Flock(this) : null;
    const cheesery = this.find("cheesery") ? new Cheesery(this, flock) : null;
    this.works = [
      ...(this.find("barn") ? [new DairyWork(this)] : []),
      ...(this.find("axe") ? [new Woodcutter(this)] : []),
      ...this.jobs.filter(({ partner }) => partner).map((bridge) => new TeamBridge(this, bridge)),
      ...(flock ? [flock] : []),
      ...(this.find("rain") ? [new Rain(this), new Mudflow(this)] : []),
      ...(this.rugWork ? [this.rugWork] : []),
      ...(building
        ? [
            building,
            new Carpentry(this, building, cheesery),
            this.slating,
            cheesery,
            new RoadClearing(this, building.hammer),
          ]
        : []),
    ];

    if (this.find("bridge")?.isRemembered && isBridgeMended()) this.openRoad();

    this.physics.world.setBounds(0, 0, size.width, size.height);
    this.camera = new FollowCamera(this.cameras.main, this.hero, this.place, this.pixelRatio, this.cameraChoice);

    // POST_UPDATE-ზე პერსონაჟი უკვე ახალ ადგილზეა.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.hero.settle(this.place.area);
      this.helper?.settle();
      this.horse?.update();
      this.tow?.settle();
      this.works.forEach((work) => work.settle?.());
      this.reins?.settle();
      this.camera.update(this.companion());
    });

    this.callbacks.onReady();
  }

  // ვის უყურებს კამერა პერსონაჟთან ერთად; null, თუ არავის.
  companion() {
    const partner = this.works.map(({ watched }) => watched).find(Boolean);
    if (partner) return partner;
    return this.helper?.isWatched && !this.helper.isRidden ? this.helper.item : null;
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
    if (SHEETS[image]) this.playIdle(picture, `${image}-idle`);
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
    const label = this.addLabel(item.x, this.labelY(item, picture), item.word);

    const added = { ...item, picture, obstacle, marker, label };
    this.hideUntilNeeded(added);
    return added;
  }

  addLabel(x, y, text) {
    return this.add
      .text(x, y, text, {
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
  hideUntilNeeded({ requires, isCrossable, picture, obstacle, marker }) {
    picture.setVisible(!requires);
    marker?.setVisible(!requires);
    obstacle.body.enable = !requires && !isCrossable;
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
    if (this.horse) this.checkReins();
  }

  // პერსონაჟი ცულს ან უროს იქნევს და ადგილიდან ვერ დაიძვრის.
  get isBusy() {
    return this.works.some((work) => work.isBusy);
  }

  get hasFreeHands() {
    return this.works.every(({ hasFreeHands = true }) => hasFreeHands);
  }

  /** ხელში სხვა საქმის ტვირთი უჭირავს. */
  hasOtherLoad(work) {
    return this.works.some((other) => other !== work && other.hasFreeHands === false);
  }

  heroSpeed() {
    // მძიმე ტვირთით ხელში პერსონაჟი უფრო ნელა დადის.
    if (!this.horse?.isRidden) return HERO_SPEED * Math.min(...this.works.map(({ pace = 1 }) => pace), 1);
    return this.tow.load ? PULL_SPEED : RIDE_SPEED;
  }

  // საით მიდის პერსონაჟი. თუ დამხმარე ცხენზე ზის, მას ცხენის მართვაც მიჰყავს.
  wantedDirection() {
    const direction = this.hero.steering.direction();
    const guided = this.works.map((work) => work.steer?.(direction)).find(Boolean);
    if (guided) return guided;
    if (this.isBusy) return STILL;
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
    const gapTo = (stone) => Math.hypot(stone.x - hero.x, stone.y - hero.y);
    // თუ ორი ქვა ახლოსაა, უახლოესის წარწერა ჩანს.
    const [stone] = this.stones
      .filter((candidate) => hero.distanceTo(candidate) < MEET_DISTANCE)
      .sort((a, b) => gapTo(a) - gapTo(b));
    // სანამ კამერა სხვაგან იყურება, წარწერა კადრის კიდეს მიეკრობოდა.
    if (!stone || this.camera.sight) {
      this.inscription.hide();
      return;
    }
    const head = hero.y - (this.horse?.isRidden ? this.horse.height : hero.height);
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
    this.setNear(near ? near.id : null, near && (this.workOn(near.id)?.actionOf?.(near.id) ?? near.action));
  }

  isWaiting({ id, requires }) {
    return !this.done.has(id) && (!requires || this.done.has(requires));
  }

  // ცხენზე მჯდომი მხოლოდ ჩამოხტომას ახერხებს.
  canAct({ id, action }) {
    if (!action) return false;
    if (this.workOn(id)) return true;
    return id === "horse" && this.done.has(id) && !this.horse.isRidden && !this.horse.isHeld;
  }

  // საქმე, რომელშიც ამ საგანთან ახლა რაღაცის გაკეთება შეიძლება.
  workOn(id) {
    return this.works.find((work) => work.canAct?.(id));
  }

  /** რასაც პერსონაჟი აკეთებს: კასრს იღებს, ხეს ჭრის ან, თუ სხვა საქმე არ აქვს, ცხენზე ჯდება. */
  act(id) {
    const work = this.workOn(id);
    if (work) work.act(id);
    else this.horse.mount();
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
    this.works.forEach((work) => work.finished?.(job));
  }

  /** სახურავზე სიპი ქვები სწორად დაეწყო. */
  finishRoof(id) {
    this.slating.finishRoof(id);
  }

  /** ფარდაგი ბოლომდე დაირღვა. */
  finishRug() {
    this.rugWork.complete();
  }

  /** მეორე ნაპირიდან გოგო აკეთებს თავის საქმეს. */
  actPartner() {
    this.workOn(this.nearId)?.actPartner?.();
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

  /** ცხენს აღვირს ჰკიდებს ან უშვებს. */
  toggleReins() {
    const { helper } = this.horse;
    if (helper.isLed) helper.letGo();
    else helper.lead();
  }

  // busy: ცხენს ტვირთი უჭირავს; led: აღვირით მიჰყავს; near: შეუძლია მოჰკიდოს; null: შორსაა.
  checkReins() {
    const { hasFreeHands, hero, horse } = this;
    const { helper } = horse;
    if (helper.isLed && !hasFreeHands) helper.letGo();
    const findState = () => {
      if (helper.isHeld) return "busy";
      if (helper.isLed) return "led";
      const isNear = Math.hypot(horse.spot.x - hero.x, horse.spot.y - hero.y) < REINS_REACH;
      return isNear && hasFreeHands && !helper.isRidden && !this.isBusy ? "near" : null;
    };
    const state = findState();
    if (state === this.reinsState) return;
    this.reinsState = state;
    this.callbacks.onReins(state);
  }

  /** დამხმარე პერსონაჟს იმ ქვასთან მიჰყავს, რომელზეც ამ საგნის სიტყვა წერია. */
  searchStone(itemId) {
    this.helper.search(this.stones.find(({ id }) => id === itemId));
  }

  /**
   * სად არის ახლა ყველაფერი: რუკისთვის. რაც ჯერ არ გამოჩენილა ან საპოვნელია, იქ არ ხვდება.
   * size: ხიდი რუკაზეც ნამდვილი ზომისაა, რომ ნაპირებს სწვდებოდეს.
   */
  survey() {
    const isShown = ({ isHidden, picture }) => !isHidden && picture.visible;
    const spotOf = ({ id, x, y }) => ({ id, x, y });
    const sizeOf = ({ picture }) => ({ width: picture.displayWidth, height: picture.displayHeight });
    return {
      hero: spotOf(this.hero),
      items: this.items.filter(isShown).map(spotOf),
      jobs: this.jobs.filter(isShown).map((job) => ({ ...spotOf(job), image: job.image ?? job.id, size: job.isFlat && sizeOf(job) })),
      stones: this.stones.map(spotOf),
    };
  }

  setNear(id, action = null) {
    if (id === this.nearId && action === this.nearAction) return;
    this.nearId = id;
    this.nearAction = action;
    this.callbacks.onNear(id, action, Boolean(this.workOn(id)?.isForPartner?.(id)));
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
    this.works.forEach((work) => work.named?.(id));
    // დამხმარე პერსონაჟს გზას აღარ უღობავს.
    if (this.helpers.some((helper) => helper.id === id)) item.obstacle.body.enable = false;
  }

  /** ნახატი იცვლება: ხე მოიჭრა ან შენობას რაღაც მიემატა. */
  redraw(thing, image) {
    thing.image = image;
    thing.picture.setTexture(image);
  }

  repair(bridge) {
    this.redraw(bridge, bridge.mendedImage);
    bridge.obstacle.body.enable = false;
    if (bridge.isRemembered) rememberBridge();
  }

  /** გზიდან აიღო: რაც დარჩა, გზისპირასაა და გავლას აღარ უშლის. */
  clearAway(thing) {
    const { image, isFlat, x = thing.x, y = thing.y } = thing.cleared;
    this.redraw(thing, image);
    this.moveItem(thing, { x, y });
    if (isFlat) thing.picture.setDepth(0);
    thing.obstacle.body.enable = false;
  }

  // ბარი მას მერე, რაც ბიჭი უღელტეხილით ჩამოვიდა და ხიდი შეაკეთა.
  openRoad() {
    this.repair(this.find("bridge"));
    this.jobs.filter(({ cleared }) => cleared).forEach((thing) => this.clearAway(thing));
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

import Phaser from "phaser";
import Barrel from "./Barrel";
import FollowCamera from "./FollowCamera";
import Helper from "./Helper";
import { HELPERS } from "./helpers";
import Hero from "./Hero";
import HorseRide from "./HorseRide";
import Inscription from "./Inscription";
import { ART, groundPart, SHEET_ART } from "./villageArt";
import { pickStoneSpots } from "./regions";
import { ART_SCALE, BASELINE, CLOUD_DEPTH, FONT, IS_CALM, LABEL_DEPTH } from "./sceneArt";
import { createMoves, framesOf, SHEETS } from "./sheets";
import Steering from "./Steering";

const GROUND_SCALE = 1.5;

const HERO_SPEED = 200;
const RIDE_SPEED = 400;
// პერსონაჟის თავამდე სიმაღლე, როცა ცხენზე ზის.
const RIDER_HEIGHT = 138;

// რამდენ პიქსელზე უნდა მიუახლოვდეს პერსონაჟი საგანს, რომ სიტყვა წააწეროს,
// კარს, რომ გაიაროს, და ქვას, რომ წარწერა დაინახოს.
const MEET_DISTANCE = 24;

const STONE_BODY = { width: 50, height: 16 };

// ერთი ადგილი: ბარი, მთა ან სახლი. რა დევს მასში, მისი რუკის ფაილიდან ირკვევა.
class PlaceScene extends Phaser.Scene {
  constructor(place, region, pixelRatio, callbacks) {
    super(place.id);
    this.place = place;
    this.region = region;
    this.pixelRatio = pixelRatio;
    this.callbacks = callbacks;
    this.groundName = `ground-${place.id}`;
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => this.callbacks.onError());
    this.load.svg(this.groundName, groundPart(this.place), { scale: GROUND_SCALE });

    // საგნების ნახატები არჩეული მხარის ყველა ადგილისთვის საერთოა და ერთხელ იტვირთება.
    const { hero, items, places } = this.region;
    const names = [
      hero.id,
      "stone",
      ...items.flatMap(({ id, brokenImage = id }) => [id, brokenImage]),
      ...places.flatMap(({ scenery }) => scenery.map(({ image }) => image)),
    ];
    new Set(names).forEach((name) => {
      if (!this.textures.exists(name)) this.load.svg(name, SHEET_ART[name] ?? ART[name], { scale: ART_SCALE });
    });
  }

  create() {
    createMoves(this, ART_SCALE);
    this.readIds = new Set();
    // რაც უკვე მოხდა: საგნები, რომლებსაც სახელი აწერია, და milking, თუ ძროხა მოწველილია.
    this.done = new Set();
    this.nearId = null;

    const { size, view, scenery, walls = [], signs = [], items, doors, stoneSpots } = this.place;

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
    this.items = items.map((item) => this.addItem(item.isHidden ? { ...item, ...free[0] } : item));
    this.stones = stones.map((stone) => this.addStone(stone));
    const barrel = this.items.find(({ id }) => id === "barrel");
    this.barrel = barrel ? new Barrel(this, barrel) : null;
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

    this.physics.world.setBounds(0, 0, size.width, size.height);
    this.camera = new FollowCamera(this.cameras.main, this.hero, this.place, this.pixelRatio);

    // POST_UPDATE-ზე პერსონაჟი უკვე ახალ ადგილზეა.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.hero.settle(this.place.area);
      this.helper?.settle();
      this.horse?.update();
      this.barrel?.update();
      this.camera.update(this.helper?.isWatched && !this.helper.isRidden ? this.helper.item : null);
    });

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
    marker.setVisible(!requires);
    obstacle.body.enable = !requires;
  }

  moveItem(item, { x, y }) {
    item.x = x;
    item.y = y;
    item.picture.setPosition(x, y).setDepth(y);
    item.label.setPosition(x, this.labelY(item, item.picture));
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
    this.hero.walk(this.wantedDirection(), this.horse?.isRidden ? RIDE_SPEED : HERO_SPEED);
    this.checkStones();
    this.checkGoals();
  }

  // საით მიდის პერსონაჟი. თუ დამხმარე ცხენზე ზის, მას ცხენის მართვაც მიჰყავს.
  wantedDirection() {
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
    const isClose = (goal) => this.hero.distanceTo(goal) < MEET_DISTANCE;
    // ჯერ უსახელო საგნები და ღია კარი, მერე ისინი, ვისთანაც რაღაცის გაკეთება შეიძლება.
    const near =
      this.goals.find((goal) => this.isWaiting(goal) && isClose(goal)) ??
      this.items.find((item) => this.canAct(item) && isClose(item));
    this.setNear(near ? near.id : null);
  }

  isWaiting({ id, requires }) {
    return !this.done.has(id) && (!requires || this.done.has(requires));
  }

  // ცხენზე მჯდომი მხოლოდ ჩამოხტომას ახერხებს.
  canAct({ id, action, needsBarrel }) {
    if (!action || !this.done.has(id) || this.horse?.isRidden) return false;
    if (id === "barrel") return this.barrel.isLying;
    return !needsBarrel || this.barrel.isCarried;
  }

  /** რასაც პერსონაჟი საგანთან აკეთებს: ცხენზე ჯდება, კასრს იღებს, ძროხას წველის. */
  act(id) {
    if (id === "horse") this.horse.mount();
    else if (id === "barrel") this.barrel.take();
    else if (id === "cow") this.milkCow();
  }

  milkCow() {
    const [cow, milk] = ["cow", "milk"].map((id) => this.items.find((item) => item.id === id));
    this.tweens.killTweensOf(cow.hint);
    cow.hint.destroy();
    this.barrel.milk(cow, milk, () => this.showMilk(milk));
  }

  // ცარიელი კასრის ნაცვლად იმავე ადგილას სავსე ჩანს.
  showMilk(milk) {
    this.done.add("milking");
    this.barrel.item.picture.setVisible(false);
    milk.picture.setVisible(true);
    milk.marker.setVisible(true);
    if (IS_CALM) return;
    this.tweens.add({ targets: milk.picture, scale: 1.25 / ART_SCALE, duration: 160, ease: "Sine.easeOut", yoyo: true });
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
    const isShown = ({ id, requires, isHidden }) =>
      !isHidden && (!requires || this.done.has(requires)) && !(id === "horse" && this.horse.isRidden);
    const spotOf = ({ id, x, y }) => ({ id, x, y });
    return {
      hero: spotOf(this.hero),
      items: this.items.filter(isShown).map(spotOf),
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
    if (item.brokenImage) this.repair(item);
    if (item.needsBarrel) {
      const barrel = this.add.image(0, 0, "barrel").setScale(0.8 / ART_SCALE);
      // სიტყვის ზემოთ, რომ არ დაფაროს.
      item.hint = this.addBubble(item.x, item.label.y - 58, barrel);
    }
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

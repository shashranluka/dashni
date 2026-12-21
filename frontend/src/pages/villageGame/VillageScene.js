import Phaser from "phaser";
import { ART, HERO_FRAME } from "./villageArt";
import { HERO_START, ITEMS, SCENERY, WORLD } from "./villageMap";

// SVG იმაზე დიდ ზომაში იხატება, ვიდრე ეკრანზე ჩანს, რომ ტელეფონის
// მკვრივ ეკრანზეც მკაფიო იყოს.
const ART_SCALE = 2;
const GROUND_SCALE = 1.5;

// ნახატის სიმაღლის რა ნაწილზეა წერტილი, რომელიც მიწას ეხება.
const BASELINE = 0.93;

const HERO_SPEED = 200;
const HERO_BODY = { width: 26, height: 14 };

// რამდენ პიქსელზე უნდა მიუახლოვდეს პერსონაჟი საგანს, რომ კითხვა გაიხსნას.
const MEET_DISTANCE = 24;

// წარწერები და ნიშნები ყოველთვის ყველაფრის ზემოთ ჩანს.
const LABEL_DEPTH = 10000;

const FONT = '"ICL Symbol", sans-serif';

const { KeyCodes } = Phaser.Input.Keyboard;

const NO_DIRECTION = { up: false, down: false, left: false, right: false };

class VillageScene extends Phaser.Scene {
  constructor({ onReady, onMeet, onError }) {
    super("Village");
    this.callbacks = { onReady, onMeet, onError };
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => this.callbacks.onError());

    Object.entries(ART).forEach(([name, url]) => {
      this.load.svg(name, url, { scale: name === "ground" ? GROUND_SCALE : ART_SCALE });
    });
  }

  create() {
    this.touch = { ...NO_DIRECTION };
    this.found = new Set();
    this.nearId = null;

    this.add.image(0, 0, "ground").setOrigin(0).setScale(1 / GROUND_SCALE).setDepth(-1);

    this.obstacles = this.physics.add.staticGroup();
    SCENERY.forEach((thing) => this.addThing(thing.image, thing));
    this.items = ITEMS.map((item) => this.addItem(item));

    this.addHero();
    this.addKeys();

    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cameras.main.startFollow(this.hero, false, 0.12, 0.12);

    this.callbacks.onReady();
  }

  addThing(image, { x, y, body }) {
    const picture = this.add.image(x, y, image).setOrigin(0.5, BASELINE).setScale(1 / ART_SCALE).setDepth(y);
    this.obstacles.add(this.add.zone(x, y - body.height / 2, body.width, body.height));
    return picture;
  }

  addItem(item) {
    const picture = this.addThing(item.id, item);
    const top = item.y - picture.displayHeight * BASELINE;

    const marker = this.add
      .container(item.x, top - 20, [
        this.add.circle(0, 0, 18, 0xffffff).setStrokeStyle(3, 0x074173),
        this.add
          .text(0, 0, "?", { fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: "#074173", resolution: ART_SCALE })
          .setOrigin(0.5),
      ])
      .setDepth(LABEL_DEPTH);

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.tweens.add({ targets: marker, y: top - 30, duration: 700, ease: "Sine.easeInOut", yoyo: true, repeat: -1 });
    }

    // ნაპოვნი სიტყვა საგნის თავზე რჩება, რომ მოთამაშემ კიდევ დაინახოს.
    const label = this.add
      .text(item.x, top, item.word, {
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

    return { ...item, marker, label };
  }

  addHero() {
    const frame = { frameWidth: HERO_FRAME.width * ART_SCALE, frameHeight: HERO_FRAME.height * ART_SCALE };
    this.textures.addSpriteSheet("hero-frames", this.textures.get("hero").getSourceImage(), frame);

    ["down", "up", "side"].forEach((view, row) => {
      const first = row * 3;
      this.anims.create({
        key: `walk-${view}`,
        frames: this.anims.generateFrameNumbers("hero-frames", { frames: [first + 1, first, first + 2, first] }),
        frameRate: 8,
        repeat: -1,
      });
    });

    this.hero = this.physics.add
      .sprite(HERO_START.x, HERO_START.y, "hero-frames", 0)
      .setOrigin(0.5, BASELINE)
      .setScale(1 / ART_SCALE)
      .setCollideWorldBounds(true);

    // body-ის ზომა ნახატის საკუთარ პიქსელებში იზომება, ამიტომ ART_SCALE-ზე მრავლდება.
    this.hero.body
      .setSize(HERO_BODY.width * ART_SCALE, HERO_BODY.height * ART_SCALE, false)
      .setOffset(
        ((HERO_FRAME.width - HERO_BODY.width) / 2) * ART_SCALE,
        (HERO_FRAME.height * BASELINE - HERO_BODY.height) * ART_SCALE,
      );

    this.standFrame = 0;
    this.physics.add.collider(this.hero, this.obstacles);
  }

  addKeys() {
    const { keyboard } = this.input;
    // ისრები გვერდს აღარ აგორებს. სხვა კლავიშებს ბრაუზერს არ ვართმევთ,
    // თორემ კითხვის ფანჯარაში Space ღილაკს ვეღარ დააჭერდა.
    this.arrows = keyboard.addKeys({
      up: KeyCodes.UP,
      down: KeyCodes.DOWN,
      left: KeyCodes.LEFT,
      right: KeyCodes.RIGHT,
    });
    this.letters = keyboard.addKeys({ up: KeyCodes.W, down: KeyCodes.S, left: KeyCodes.A, right: KeyCodes.D }, false);
  }

  update() {
    this.moveHero();
    this.checkItems();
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
    this.hero.body.velocity.set(dx, dy).setLength(HERO_SPEED);

    const view = dx !== 0 ? "side" : dy < 0 ? "up" : "down";
    this.standFrame = { down: 0, up: 3, side: 6 }[view];
    this.hero.setFlipX(dx < 0);
    this.hero.play(`walk-${view}`, true);
    // ვინც უფრო დაბლა დგას, ის უფრო ახლოსაა და წინ უნდა დაიხატოს.
    this.hero.setDepth(this.hero.y);
  }

  stopHero() {
    this.hero.setVelocity(0);
    this.hero.anims.stop();
    this.hero.setFrame(this.standFrame);
  }

  checkItems() {
    const near = this.items.find((item) => this.distanceTo(item) < MEET_DISTANCE);
    const nearId = near ? near.id : null;
    if (nearId === this.nearId) return;

    // კითხვა მხოლოდ მიახლოების მომენტში იხსნება. თუ მოთამაშემ დახურა,
    // იმავე ადგილზე აღარ გამეორდება, სანამ არ მოშორდება და თავიდან არ მივა.
    this.nearId = nearId;
    if (near && !this.found.has(near.id)) {
      this.freeze();
      this.callbacks.onMeet(near.id);
    }
  }

  distanceTo({ x, y, body }) {
    const dx = Math.max(Math.abs(this.hero.x - x) - (body.width + HERO_BODY.width) / 2, 0);
    const dy = Math.max(y - body.height - this.hero.y, this.hero.y - HERO_BODY.height - y, 0);
    return Math.hypot(dx, dy);
  }

  freeze() {
    this.touch = { ...NO_DIRECTION };
    this.input.keyboard.resetKeys();
    this.stopHero();
    this.scene.pause();
  }

  setDirection(direction, pressed) {
    this.touch[direction] = pressed;
  }

  markFound(id) {
    const item = this.items.find((candidate) => candidate.id === id);
    this.found.add(id);
    item.marker.setVisible(false);
    item.label.setVisible(true);
  }

  startOver() {
    this.found.clear();
    this.nearId = null;
    this.items.forEach(({ marker, label }) => {
      marker.setVisible(true);
      label.setVisible(false);
    });
    this.standFrame = 0;
    this.hero.setFlipX(false).setDepth(HERO_START.y);
    this.hero.body.reset(HERO_START.x, HERO_START.y);
    this.scene.resume();
  }
}

export default VillageScene;

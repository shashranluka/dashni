import { ART_SCALE, IS_CALM } from "./sceneArt";
import { createStream } from "./stream";

// საით იყურება კამერა, სანამ ღვარცოფი ჩაივლის: ხიდთან.
const SIGHT = { x: 1010, y: 370 };
const LOOK_TIME = 1500;
const WATCH_TIME = IS_CALM ? 3500 : 7500;
// რამდენ ხანში აღწევს ღვარცოფის თავი კალაპოტის ბოლოს.
const PASS_TIME = 4200;
const DRY_TIME = 3000;
// კალაპოტის ამ ნაწილზე ტალახი ნაპირზეც გადმოდის: იქ ეწერება ღვარცოფს სახელი.
const SPILL = 0.36;

// ტალახი კალაპოტს სცდება. ფენები ნაპირიდან შუისკენ: ფერი და რა ნაწილს ფარავს.
const SWELL = 1.28;
const LAYERS = [
  { color: 0x54575b, size: 1 },
  { color: 0x74777b, size: 0.88 },
  { color: 0x868a8d, size: 0.56 },
];
// ღია და მუქი ზოლები მორიგეობით. swing: რამდენად იკლაკნება.
const STREAK = { colors: [0x9da0a3, 0x5f6266], count: 44, length: 0.06, pace: 1.35, swing: 0.12 };
const LEAST_WIDTH = 50;

// რაც ტალახს მოაქვს. ნახევარი ლოდები თავშია, დანარჩენი და მორები უფრო უკან.
const ROCKS = 54;
const LOGS = 5;
// სანამ ღვარცოფი მიედინება, ყველა ლოდი და მორი ამდენი გავლის შემდეგ თავიდან ჩამოდის.
const LAP = 1.7;
// ამ სიგანის კალაპოტში ლოდი ნამდვილი ზომისაა, ვიწროში კი უფრო პატარა.
const USUAL_WIDTH = 108;

const between = (min, max) => min + Math.random() * (max - min);

/**
 * Mudflow
 * ღვარცოფი მთაში: წვიმის გადაღების მერე ქედიდან მდინარის კალაპოტში ჩამოდის და ხიდის ქვეშ
 * გადის, სანამ სახელი არ დაეწერება. თავიდან კამერა იქით იხედება, მერე კი პერსონაჟს უბრუნდება.
 * ვისაც ზედმეტი მოძრაობა აწუხებს, უძრავ ტალახს ხედავს.
 */
class Mudflow {
  constructor(scene) {
    this.scene = scene;
    const { river } = scene.place;
    this.stream = createStream(river);
    // აქედან მარჯვნივ და ქვემოთ მდინარე აღარ არის.
    this.edge = {
      x: Math.max(...river.map(([x, , width]) => x + width)),
      y: Math.max(...river.map(([, y, width]) => y + width)),
    };
    // კამერა მდინარეს უყურებს და პერსონაჟი ამ დროს დგას.
    this.isBusy = false;
    this.mud = null;
    this.drift = [];
    // სად არის ღვარცოფის თავი. 1-ის მერე ბოლოს უკვე გასცდა და უკან დარჩენილი მიედინება.
    this.front = 0;
    this.swell = SWELL;
  }

  finished(job) {
    if (job === "rain-over") this.look();
  }

  named(id) {
    if (id !== "mudflow") return;
    if (IS_CALM) this.clear();
    else this.dry();
  }

  look() {
    const { camera, hero, time, tweens } = this.scene;
    const sight = { x: hero.x, y: hero.y };
    const turnTo = ({ x, y }, onComplete) =>
      tweens.add({ targets: sight, x, y, duration: LOOK_TIME, ease: "Sine.easeInOut", onComplete });
    const turnBack = () => {
      this.isBusy = false;
      camera.lookAt(null);
    };
    this.isBusy = true;
    if (IS_CALM) {
      camera.lookAt(SIGHT);
      this.flow();
      time.delayedCall(WATCH_TIME, turnBack);
      return;
    }
    camera.lookAt(sight);
    turnTo(SIGHT, () => {
      this.flow();
      time.delayedCall(WATCH_TIME, () => turnTo(hero, turnBack));
    });
  }

  // ხიდი 0 სიღრმეზეა და ტალახი მის ქვეშ გადის.
  flow() {
    const { scene } = this;
    this.mud = scene.add.graphics().setDepth(-0.5);
    this.streaks = Array.from({ length: STREAK.count }, () => ({ start: Math.random(), side: between(-0.85, 0.85) }));
    this.drift = [
      ...Array.from({ length: ROCKS }, (_, index) => this.addRock(index < ROCKS / 2 ? 0.14 : LAP)),
      ...Array.from({ length: LOGS }, () => this.addLog()),
    ];
    if (!IS_CALM) return;
    this.front = 1;
    this.draw();
    scene.finish("flooding");
  }

  // lag: ღვარცოფის თავიდან რამდენით უკან მოდის; spin: რამდენ გრადუსს ტრიალდება მთელ გზაზე.
  addRock(farthest) {
    return this.addDrift("mudrock", { lag: between(0, farthest), size: between(0.25, 1.2), spin: between(-220, 220) });
  }

  addLog() {
    return this.addDrift("sprucelog", { lag: between(0.1, 1.4), size: 0.8, spin: between(-40, 40) });
  }

  addDrift(image, part) {
    const picture = this.scene.add.image(0, 0, image).setDepth(-0.4).setVisible(false);
    return { picture, side: between(-0.8, 0.8), turn: between(0, 360), ...part };
  }

  // ტალახი იკლებს და კალაპოტში ისევ მდინარე რჩება.
  dry() {
    this.scene.tweens.add({
      targets: this,
      swell: 0,
      duration: DRY_TIME,
      ease: "Sine.easeIn",
      onComplete: () => this.clear(),
    });
  }

  clear() {
    this.mud.destroy();
    this.mud = null;
    this.drift.forEach(({ picture }) => picture.destroy());
    this.drift = [];
  }

  update(delta) {
    if (!this.mud || IS_CALM) return;
    const { scene } = this;
    this.front += delta / PASS_TIME;
    if (this.front > SPILL && !scene.done.has("flooding")) scene.finish("flooding");
    if (this.isSeen) this.draw();
  }

  // ღვარცოფი დიდხანს მიედინება: როცა კადრში არ არის, ტყუილად არ იხატება.
  get isSeen() {
    const { x, y } = this.scene.cameras.main.worldView;
    return x < this.edge.x && y < this.edge.y;
  }

  draw() {
    const { front, mud, stream, swell } = this;
    const head = Math.min(front, 1);
    // კიდე უსწორმასწოროა და ნაკადთან ერთად ირხევა.
    const wave = (index) => 1 + 0.06 * Math.sin(index * 0.9 - front * 26) + 0.05 * Math.sin(index * 2.3 - front * 41);
    // ზოლის ორივე ბოლო მრგვალია.
    const ends = [stream.at(0), stream.at(head)];
    mud.clear();
    LAYERS.forEach(({ color, size }) => {
      mud.fillStyle(color).fillPoints(stream.band(head, (index) => swell * size * wave(index)), true);
      ends.forEach(({ x, y, width }) => mud.fillCircle(x, y, (width / 2) * swell * size));
    });
    this.drawStreaks(head);
    this.drift.forEach((thing) => this.carry(thing));
  }

  // ზოლები აჩვენებს, საით მიედინება.
  drawStreaks(head) {
    const { front, mud, stream, streaks, swell } = this;
    streaks.forEach(({ start, side }, index) => {
      const from = (start + front * STREAK.pace) % 1;
      const points = [0, 0.25, 0.5, 0.75, 1].map((part) =>
        stream.at(from + part * STREAK.length, (side + STREAK.swing * Math.sin(part * 6 + index)) * swell),
      );
      if (from + STREAK.length > head || points[0].width < LEAST_WIDTH) return;
      mud.lineStyle(3, STREAK.colors[index % 2], 0.6).strokePoints(points);
    });
  }

  carry({ picture, lag, side, size, turn, spin }) {
    const { front, stream, swell } = this;
    const part = (front - lag) % LAP;
    const shrink = Math.min(swell, 1);
    const { x, y, width } = stream.at(part, side * shrink);
    picture
      .setVisible(part > 0 && part < 1)
      .setPosition(x, y)
      .setAngle(turn + spin * part)
      .setScale(((width / USUAL_WIDTH) * size * shrink) / ART_SCALE);
  }
}

export default Mudflow;

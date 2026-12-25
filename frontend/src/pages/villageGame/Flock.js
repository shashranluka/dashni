import Hint from "./Hint";
import { framesOf } from "./sheets";
import Sheep from "./Sheep";

// სადგომის წერტილიდან: სადამდე მიჰყავს ცხვარი ძაღლს, სად გადის ჭიშკარში და სად დგება შიგნით.
const DOORSTEP = { x: 5, y: 36, body: { width: 26, height: 14 } };
const GATE = { x: 5, y: -6 };
// სადამდე გამოდის მოსაწველად.
const OUTSIDE = { x: 5, y: 36 };
const PLACES = [{ x: -92, y: -58 }, { x: 90, y: -56 }, { x: 0, y: -64 }, { x: -54, y: -14 }, { x: 50, y: -14 }];
// რამდენ ხანს უყურებს მოთამაშე სავსე სადგომს, სანამ თამაში დასრულდება (მილიწამი).
const ADMIRE_TIME = 1200;

const move = ({ x, y }, by) => ({ x: x + by.x, y: y + by.y });

/**
 * Flock
 * ცხვრები თავიდან გაფანტულები არიან. როცა მათაც, სადგომსაც და ძაღლსაც სახელი აწერია,
 * ძაღლი მათ კრებს და სადგომში ერეკება. ბოლოს შესვლისას ჭიშკარი იკეტება. მერე სათითაოდ
 * მოსაწველად გამოდიან.
 */
class Flock {
  constructor(scene) {
    this.scene = scene;
    this.dog = scene.find("dog");
    this.fold = scene.find("fold");
    // სიტყვა მხოლოდ პირველს აწერია: „ჟე“ კრებითი სახელია.
    this.items = [scene.find("sheep"), ...scene.jobs.filter(({ image }) => image === "sheep")];
    this.sheep = this.items.map((item) => new Sheep(scene, item));
    this.doorstep = { ...move(this.fold, DOORSTEP), body: DOORSTEP.body };
    this.wayHome = null;
    // წინა ღობე ცალკე ნახატია: შესული ცხვრები მის უკან ჩანან.
    this.front = scene.addPicture("foldopen", { x: this.fold.x, y: this.fold.y });
    this.hint = new Hint(scene);
  }

  named() {
    const { done } = this.scene;
    if (this.wayHome || !done.has("sheep")) return;
    if (!done.has("fold")) {
      this.askFor("fold", 0.11);
      return;
    }
    this.askFor(framesOf("dog"), 0.26);
    if (!done.has("dog")) return;
    this.items.forEach(({ obstacle }) => { obstacle.body.enable = false; });
    this.wayHome = this.scene.findWay(this.doorstep);
  }

  // რა სჭირდება ახლა: ნიშანი სიტყვის ზემოთაა, რომ არ დაფაროს.
  askFor(texture, scale) {
    const [{ x, label }] = this.items;
    this.hint.show({ x, y: label.y - 58 }, texture, scale);
  }

  update(delta) {
    if (!this.wayHome) return;
    const outside = this.sheep.filter(({ isOutside }) => isOutside);
    outside.forEach((sheep) => {
      const herd = outside.filter((mate) => mate !== sheep);
      sheep.flee(this.dog, herd, this.scene.hero, this.wayHome, delta);
      if (sheep.isRunning && sheep.isAt(this.doorstep)) this.letIn(sheep);
    });
    if (outside.some(({ isRunning }) => isRunning)) this.hint.hide();
    this.sheep.filter(({ isOutside, isHome }) => !isOutside && !isHome).forEach((sheep) => sheep.walkIn(delta));
  }

  letIn(sheep) {
    sheep.place = PLACES[this.sheep.filter(({ isOutside }) => !isOutside).length];
    this.sendHome(sheep, () => {
      if (this.sheep.every(({ isHome }) => isHome)) this.close();
    });
  }

  sendHome(sheep, onArrive) {
    sheep.follow([move(this.fold, GATE), move(this.fold, sheep.place)], onArrive);
  }

  /** @param {(item: object) => void} onOut */
  bringOut(sheep, onOut) {
    this.front.setTexture("foldopen");
    sheep.follow([move(this.fold, GATE), move(this.fold, OUTSIDE)], () => {
      sheep.item.picture.setFlipX(false);
      onOut(sheep.item);
    });
  }

  takeBack(sheep) {
    this.sendHome(sheep, () => this.front.setTexture("foldclosed"));
  }

  close() {
    this.front.setTexture("foldclosed");
    this.scene.time.delayedCall(ADMIRE_TIME, () => this.scene.finish("herding"));
  }

  settle() {
    this.sheep.forEach((sheep) => sheep.settle());
  }
}

export default Flock;

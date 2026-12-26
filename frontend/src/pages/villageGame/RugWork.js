import Hint from "./Hint";

// ნიშანი ფარდაგის ზედა მარჯვენა კუთხესთან, რომ კედელზე თვითონ ფარდაგი არ დაფაროს.
const HINT = { x: 74, y: -86 };

/**
 * RugWork
 * სახლში კედელზე ძველი ფარდაგი ჰკიდია და პერსონაჟს მისი დარღვევა შეუძლია. კოჭებს React-ის
 * ფანჯარა აჩვენებს.
 */
class RugWork {
  constructor(scene) {
    this.scene = scene;
    this.rug = scene.find("rug");
    this.hint = new Hint(scene);
    this.hint.show({ x: this.rug.x + HINT.x, y: this.rug.y + HINT.y }, "skeins", 0.2);
  }

  canAct(id) {
    return id === this.rug.id && !this.scene.done.has("unravelling");
  }

  act() {
    this.scene.callbacks.onRug();
  }

  /** ძაფი ბოლომდე დაიხვა: ფარდაგის ადგილას შულოები ჰკიდია. */
  complete() {
    this.hint.hide();
    this.scene.redraw(this.rug, "skeins");
    this.scene.finish("unravelling");
  }
}

export default RugWork;

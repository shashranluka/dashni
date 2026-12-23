import Barrel from "./Barrel";
import Cow from "./Cow";
import Dairy from "./Dairy";

/**
 * DairyWork
 * გომურის საქმე: ძროხის შერეკვა, მოწველა და ფარდულში რძის დღვება.
 */
class DairyWork {
  constructor(scene) {
    this.scene = scene;
    this.cow = new Cow(scene, scene.find("cow"), scene.find("barn"));
    this.barrel = new Barrel(scene, scene.find("barrel"), scene.find("milk"));
    this.dairy = new Dairy(scene, scene.find("dairy"));
  }

  named(id) {
    if (id === "cow" || id === "barn") this.cow.prepare();
  }

  canAct(id) {
    const { barrel, cow, scene } = this;
    if (scene.horse.isRidden) return false;
    // ფარდულს სახელი არ სჭირდება: მთავარია, რძე მოიტანოს.
    if (id === "dairy") return barrel.carries("milk");
    if (!scene.done.has(id)) return false;
    return id === "cow" ? cow.isHome && barrel.carries("barrel") : barrel.canTake(id);
  }

  act(id) {
    if (id === "cow") this.milk();
    else if (id === "dairy") this.churn();
    else this.take(id);
  }

  take(id) {
    this.barrel.take();
    if (id === "milk") this.dairy.askForMilk();
  }

  milk() {
    this.cow.hint.hide();
    this.barrel.milk(this.cow.item, () => this.scene.finish("milking"));
  }

  churn() {
    this.barrel.pour(this.dairy.barrelSpot);
    this.dairy.churn(() => this.scene.finish("churning"));
  }

  update(delta) {
    this.cow.update(delta);
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    this.barrel.update();
  }
}

export default DairyWork;

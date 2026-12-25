import Hint from "./Hint";
import { holdInArms } from "./holdInArms";
import { ART_SCALE, BASELINE } from "./sceneArt";

// ხელში დასტის ნაწილი უჭირავს, მძიმეა და ნელა დადის.
const LOAD_SIZE = 0.7;
const LOADED_PACE = 0.55;
const HINT_GAP = 28;
const LABEL_HEIGHT = 58;

/**
 * Slating
 * სახურავის სიპი ქვა მთაში: ბიჭს დასტიდან მიაქვს და ძელებზე აწყობს. დაწყობას და წვიმით
 * შემოწმებას React-ის ფანჯარა აჩვენებს.
 */
class Slating {
  constructor(scene, building) {
    this.scene = scene;
    this.building = building;
    this.pile = scene.find("slate");
    this.isCarrying = false;
    const picture = scene.add.image(0, 0, "slate").setOrigin(0.5, BASELINE).setScale(LOAD_SIZE / ART_SCALE).setVisible(false);
    this.load = { picture };
    this.hint = new Hint(scene);
  }

  get pace() {
    return this.isCarrying ? LOADED_PACE : 1;
  }

  get hasFreeHands() {
    return !this.isCarrying;
  }

  canAct(id) {
    const { building, isCarrying, scene } = this;
    if (scene.horse.isRidden) return false;
    if (id === "slate") return scene.done.has(id) && scene.hasFreeHands && building.bare.length > 0;
    return isCarrying && building.bare.some(({ target }) => target.id === id);
  }

  actionOf(id) {
    return id === "slate" ? null : "დააწყვე სიპი ქვები";
  }

  act(id) {
    const { building, scene } = this;
    if (id === "slate") this.carry(true);
    else scene.callbacks.onRoof(building.bare.find(({ target }) => target.id === id).target);
  }

  /** ქვები ფანჯარაში სწორად დაეწყო. */
  finishRoof(id) {
    this.carry(false);
    this.building.complete(this.building.bare.find(({ target }) => target.id === id));
    this.guide();
  }

  carry(isCarrying) {
    this.isCarrying = isCarrying;
    this.load.picture.setVisible(isCarrying);
    this.guide();
  }

  named(id) {
    if (id === "slate") this.guide();
  }

  finished() {
    this.guide();
  }

  // ნიშანი აჩვენებს, საიდან წაიღოს ქვები ან სად მიიტანოს.
  guide() {
    const { building, hint, isCarrying, pile, scene } = this;
    const [work] = building.bare;
    if (!work || !scene.done.has("slate")) {
      hint.hide();
      return;
    }
    const { x, y, picture } = work.target;
    const spot = isCarrying
      ? { x, y: y - picture.displayHeight * BASELINE - HINT_GAP }
      : { x: pile.x, y: pile.label.y - LABEL_HEIGHT };
    hint.show(spot, "slate", 0.36);
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    if (this.isCarrying) holdInArms(this.scene, this.load);
  }
}

export default Slating;

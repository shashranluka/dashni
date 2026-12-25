import Barrel from "./Barrel";
import Dairy from "./Dairy";
import Hint from "./Hint";
import { holdInArms } from "./holdInArms";
import { BASELINE } from "./sceneArt";
import { framesOf } from "./sheets";

// ერთი ცხვარი ცოტა რძეს იძლევა: კასრს ამდენი ავსებს.
const SHEEP_TO_MILK = 3;
// ცხვრის წერტილიდან: მწველავი და ჭავლები.
const MILKING = { milker: { x: -68, y: 10 }, streams: [-42, -36], top: -36, length: 11 };
// საყველის წერტილიდან: ქვაბი, სად დგას პერსონაჟი მორევისას, სად რჩება ცარიელი კასრი და გუდა.
const LAYOUT = { churn: { x: -18, y: -44 }, churner: { x: 20, y: 15 }, barrel: { x: -70, y: 14 } };
const GUDA_SPOT = { x: 72, y: 14 };
// იქვე ყველს თავზე სიტყვა აწერია, ამიტომ გუდის სახელი ქვემოთ ჩადის.
const GUDA_LABEL_DROP = 42;
const TALLY_DROP = 46;
const HINT_GAP = 28;
const LABEL_HEIGHT = 58;

/**
 * Cheesery
 * საყველე მთაში: ძელებით შენდება (ძელები Carpentry-ს მოაქვს), სადგომიდან გამოყვანილი ცხვრები
 * იწველება და, როცა რძეც და გუდაც მოტანილია, ყველი ამოდის.
 */
class Cheesery {
  constructor(scene, flock) {
    this.scene = scene;
    this.flock = flock;
    this.hut = scene.find("cheesery");
    // რასაც ძელები აკლია. roof: როგორი ხდება თითო შეკვრის შემდეგ.
    this.needBeams = [{ target: this.hut, roof: [...this.hut.extraImages] }];
    this.kettle = new Dairy(scene, this.hut, LAYOUT);
    this.kettle.dasher.setVisible(false);
    this.barrel = new Barrel(scene, scene.find("pail"), scene.find("milk"));
    this.guda = scene.find("guda");
    this.isGudaCarried = false;
    this.hasGuda = false;
    this.hasMilk = false;
    this.milked = 0;
    const { x, y } = this.barrel.full;
    this.tally = scene.addLabel(x, y + TALLY_DROP, "");
    this.isBusy = false;
    this.hint = new Hint(scene);
  }

  get hasFreeHands() {
    return !this.barrel.isCarried && !this.isGudaCarried;
  }

  named() {
    this.guide();
  }

  finished() {
    this.guide();
  }

  canAct(id) {
    const { barrel, hasGuda, isGudaCarried, scene } = this;
    const { done, hasFreeHands, horse } = scene;
    if (horse.isRidden || !done.has("cheesery")) return false;
    if (id === "cheesery") return barrel.carries("milk") || isGudaCarried;
    if (id === "fold") return done.has(id) && (barrel.carries("pail") || (barrel.isStanding && hasFreeHands));
    if (!hasFreeHands) return false;
    if (id === "pail") return done.has("herding") && barrel.canTake(id);
    if (id === "guda") return done.has(id) && !hasGuda;
    return done.has(id) && barrel.canTake(id);
  }

  actionOf(id) {
    if (id !== "cheesery") return null;
    if (this.hasGuda || this.hasMilk) return "ამოიყვანე ყველი";
    return this.isGudaCarried ? "დადე გუდა" : "ჩაასხი რძე";
  }

  act(id) {
    if (id === "fold") this.milk();
    else if (id === "cheesery") this.bring();
    else if (id === "guda") this.takeGuda();
    else this.barrel.take();
    this.guide();
  }

  /** ძელების ერთი შეკვრა დაიდო. ბოლოს საყველე მზადაა. */
  cover({ target, roof }) {
    this.scene.redraw(target, roof.shift());
    if (roof.length > 0) return;
    this.needBeams = [];
    this.kettle.dasher.setVisible(true);
    this.scene.finish(target.id);
  }

  milk() {
    const { barrel, flock, milked, scene } = this;
    const sheep = flock.sheep[milked];
    const isEnough = milked + 1 === SHEEP_TO_MILK;
    this.isBusy = true;
    flock.bringOut(sheep, (item) => {
      barrel.milk(item, MILKING, () => {
        this.milked += 1;
        this.isBusy = false;
        this.tally.setText(`${this.milked}/${SHEEP_TO_MILK}`).setVisible(!isEnough);
        flock.takeBack(sheep);
        if (isEnough) scene.finish("milking");
        else this.guide();
      }, isEnough);
    });
  }

  takeGuda() {
    const { guda } = this;
    this.isGudaCarried = true;
    guda.obstacle.body.enable = false;
    guda.label.setVisible(false);
  }

  // რძე ქვაბში ისხმება, გუდა კი გვერდით იდება. ყველი მაშინ ამოდის, როცა ორივე აქ არის.
  bring() {
    const { barrel, guda, hut, kettle, scene } = this;
    if (this.isGudaCarried) {
      this.isGudaCarried = false;
      this.hasGuda = true;
      scene.moveItem(guda, { x: hut.x + GUDA_SPOT.x, y: hut.y + GUDA_SPOT.y });
      guda.label.setY(guda.y + GUDA_LABEL_DROP).setVisible(true);
    } else {
      barrel.pour(kettle.barrelSpot);
      this.hasMilk = true;
    }
    if (!this.hasGuda || !this.hasMilk) return;
    this.isBusy = true;
    kettle.churn(() => {
      this.isBusy = false;
      scene.finish("cheesemaking");
    });
  }

  // ნიშანი აჩვენებს, რა არის შემდეგი: კასრის აღება, ცხვრის მოწველა თუ რძისა და გუდის მოტანა.
  guide() {
    const { barrel, guda, hint, hut, isBusy, isGudaCarried, scene } = this;
    const { done } = scene;
    const overLabel = ({ x, label }) => ({ x, y: label.y - LABEL_HEIGHT });
    const overPicture = ({ x, y, picture }) => ({ x, y: y - picture.displayHeight * BASELINE - HINT_GAP });
    if (!done.has("cheesery") || isBusy) hint.hide();
    else if (barrel.carries("pail") || barrel.isStanding) hint.show(overLabel(scene.find("fold")), framesOf("sheep"), 0.3);
    else if (barrel.carries("milk")) hint.show(overPicture(hut), "milk", 0.8);
    else if (isGudaCarried) hint.show(overPicture(hut), "guda", 0.5);
    else if (done.has("herding") && barrel.canTake("pail")) hint.show(overPicture(barrel.item), "barrel", 0.8);
    else if (done.has("milk") && !this.hasMilk) hint.show(overLabel(barrel.full), "cheesery", 0.16);
    else if (done.has("guda") && !this.hasGuda) hint.show(overLabel(guda), "cheesery", 0.16);
    else hint.hide();
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  settle() {
    this.barrel.update();
    if (this.isGudaCarried) holdInArms(this.scene, this.guda);
  }
}

export default Cheesery;

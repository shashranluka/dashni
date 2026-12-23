import Hint from "./Hint";
import { IS_CALM } from "./sceneArt";

// ფარდულის წერტილიდან: სადღვების თავი, სად დგას პერსონაჟი დღვებისას და სად რჩება კასრი.
const CHURN = { x: -62, y: -52 };
const CHURNER = { x: -24, y: 15 };
const BARREL_SPOT = { x: -95, y: 30 };
const HINT_HEIGHT = 196;

const DASHER = { length: 36, lift: 15, time: 230, repeat: 6 };

/**
 * Dairy
 * ფარდული, სადაც რძეს დღვებენ. ჯოხი სადღვებში ცალკეა, რომ ამოძრავდეს.
 */
class Dairy {
  constructor(scene, { x, y }) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.dasher = scene.add
      .container(x + CHURN.x, y + CHURN.y, [
        scene.add.rectangle(0, 0, 5, DASHER.length, 0xd9b27c).setOrigin(0.5, 1),
        scene.add.rectangle(0, -DASHER.length, 18, 5, 0xc3955f),
      ])
      .setDepth(y + 0.5);
    this.hint = new Hint(scene);
  }

  get barrelSpot() {
    return { x: this.x + BARREL_SPOT.x, y: this.y + BARREL_SPOT.y };
  }

  /** მოთამაშეს ანიშნებს, რომ რძე აქ უნდა მოიტანოს. */
  askForMilk() {
    this.hint.show({ x: this.x, y: this.y - HINT_HEIGHT }, "milk", 0.8);
  }

  churn(onDone) {
    const { scene, dasher } = this;
    this.hint.hide();
    scene.hero.place({ x: this.x + CHURNER.x, y: this.y + CHURNER.y });
    scene.hero.view = "side";
    scene.hero.sprite.setFlipX(true);

    if (IS_CALM) {
      onDone();
      return;
    }
    const { lift, time, repeat } = DASHER;
    scene.tweens.add({
      targets: dasher,
      y: dasher.y - lift,
      duration: time,
      ease: "Sine.easeInOut",
      yoyo: true,
      repeat,
      onComplete: onDone,
    });
  }
}

export default Dairy;

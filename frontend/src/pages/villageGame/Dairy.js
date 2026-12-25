import Hint from "./Hint";
import { IS_CALM } from "./sceneArt";

const HINT_HEIGHT = 196;

const DASHER = { length: 36, lift: 15, time: 230, repeat: 6 };

/**
 * Dairy
 * ფარდული, სადაც რძეს დღვებენ, ან საყველე, სადაც ქვაბში ურევენ. ჯოხი ცალკეა, რომ ამოძრავდეს.
 */
class Dairy {
  /** @param {{ churn: object, churner: object, barrel: object }} layout - წერტილები შენობის წერტილიდან */
  constructor(scene, { x, y }, layout) {
    this.scene = scene;
    this.layout = layout;
    this.x = x;
    this.y = y;
    this.dasher = scene.add
      .container(x + layout.churn.x, y + layout.churn.y, [
        scene.add.rectangle(0, 0, 5, DASHER.length, 0xd9b27c).setOrigin(0.5, 1),
        scene.add.rectangle(0, -DASHER.length, 18, 5, 0xc3955f),
      ])
      .setDepth(y + 0.5);
    this.hint = new Hint(scene);
  }

  get barrelSpot() {
    const { barrel } = this.layout;
    return { x: this.x + barrel.x, y: this.y + barrel.y };
  }

  /** მოთამაშეს ანიშნებს, რომ რძე აქ უნდა მოიტანოს. */
  askForMilk() {
    this.hint.show({ x: this.x, y: this.y - HINT_HEIGHT }, "milk", 0.8);
  }

  churn(onDone) {
    const { dasher, layout, scene } = this;
    this.hint.hide();
    scene.hero.place({ x: this.x + layout.churner.x, y: this.y + layout.churner.y });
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

import { ART_SCALE, CLOUD_DEPTH, IS_CALM } from "./sceneArt";

// პიქსელი მილიწამში: წვეთები ოდნავ ირიბად ცვივა, როგორც ნახატშია.
const FALL = { x: -0.13, y: 0.6 };
const FADE_TIME = 1500;

/**
 * Rain
 * წვიმა მთაში: იწყება, როცა სახლი გადახურულია, და გადაიღებს, როცა წვიმას სახელი დაეწერება.
 * მერე ღვარცოფი მოდის (Mudflow.js).
 */
class Rain {
  constructor(scene) {
    this.scene = scene;
    this.drops = null;
  }

  finished(job) {
    if (job !== "site" || IS_CALM) return;
    const { x, y, width, height } = this.scene.place.view;
    this.drops = this.scene.add
      .tileSprite(x, y, width, height, "rainfall")
      .setOrigin(0)
      .setTileScale(1 / ART_SCALE)
      .setDepth(CLOUD_DEPTH + 1)
      .setAlpha(0);
    this.fade(1);
  }

  named(id) {
    if (id !== "rain") return;
    if (!this.drops) {
      this.scene.finish("rain-over");
      return;
    }
    this.fade(0, () => {
      this.drops.destroy();
      this.drops = null;
      this.scene.finish("rain-over");
    });
  }

  fade(alpha, onComplete) {
    this.scene.tweens.add({ targets: this.drops, alpha, duration: FADE_TIME, onComplete });
  }

  update(delta) {
    if (!this.drops) return;
    this.drops.tilePositionX -= FALL.x * delta * ART_SCALE;
    this.drops.tilePositionY -= FALL.y * delta * ART_SCALE;
  }
}

export default Rain;

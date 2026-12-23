import { ART_SCALE } from "./sceneArt";

/**
 * Hint
 * ერთი მრგვალი ნიშანი, რომელიც აჩვენებს, რა ნივთი ან ცხოველია ახლა საჭირო და სად. ყოველთვის
 * მხოლოდ ბოლო ჩანს.
 */
class Hint {
  constructor(scene) {
    this.scene = scene;
    this.bubble = null;
  }

  /**
   * @param {{ x: number, y: number }} spot
   * @param {string} texture
   * @param {number} scale - ნახატი ნიშანში უნდა ჩაეტიოს
   */
  show({ x, y }, texture, scale) {
    this.hide();
    this.bubble = this.scene.addBubble(x, y, this.scene.add.image(0, 0, texture, 0).setScale(scale / ART_SCALE));
  }

  hide() {
    if (!this.bubble) return;
    this.scene.tweens.killTweensOf(this.bubble);
    this.bubble.destroy();
    this.bubble = null;
  }
}

export default Hint;

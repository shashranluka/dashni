const STILL = { x: 0, y: 0 };

/**
 * Steering
 * საით ეუბნება მოთამაშე პერსონაჟს ან დამხმარეს წასვლას: კლავიშებით ან ეკრანის ჯოისტიკით.
 */
class Steering {
  /**
   * @param {Phaser.Scene} scene
   * @param {{ up: string, down: string, left: string, right: string }} keys
   * @param {boolean} isCaptured - true: ბრაუზერი ამ კლავიშებს აღარ იყენებს და ისრები გვერდს არ აგორებს
   */
  constructor(scene, keys, isCaptured) {
    this.keys = scene.input.keyboard.addKeys(keys, isCaptured);
    // თითო ღერძზე -1, 0 ან 1.
    this.stick = STILL;
  }

  direction() {
    const { up, down, left, right } = this.keys;
    const x = Number(right.isDown) - Number(left.isDown);
    const y = Number(down.isDown) - Number(up.isDown);
    return x || y ? { x, y } : this.stick;
  }

  release() {
    Object.values(this.keys).forEach((key) => key.reset());
    this.stick = STILL;
  }
}

export default Steering;

import { ART_SCALE, FONT, LABEL_DEPTH } from "./sceneArt";

// ქვის წარწერა გადიდებულ დაფაზე ჩნდება, ქვისა და პერსონაჟის თავს ზემოთ:
// თვითონ ქვაზე რომ ეწეროს, წინ მდგომი პერსონაჟი დაფარავდა.
const HEIGHT = 58;
const PADDING = 22;
const GAP = 10;
const RADIUS = 16;

class Inscription {
  constructor(scene) {
    this.scene = scene;
    this.word = null;
    this.board = scene.add.graphics();
    this.text = scene.add
      .text(0, 0, "", {
        fontFamily: FONT,
        fontSize: "32px",
        color: "#2b2c32",
        padding: { x: 4, y: 8 },
        resolution: ART_SCALE,
      })
      .setOrigin(0.5);
    this.view = scene.add
      .container(0, 0, [this.board, this.text])
      .setDepth(LABEL_DEPTH + 1)
      .setVisible(false);
  }

  /** @param {number} top - რის ზემოთ უნდა დადგეს დაფა */
  show(word, x, top) {
    if (word !== this.word) this.write(word);

    const { worldView, zoom } = this.scene.cameras.main;
    // კამერა შორსაც რომ იყოს, სიტყვა იმავე ზომის უნდა დარჩეს: თუშურ ასოებს წვრილი ნიშნები აქვს.
    const scale = Math.max(this.scene.pixelRatio / zoom, 1);
    const height = HEIGHT * scale;
    // რუკის კიდესთან და ვიწრო ეკრანზე დაფა ხილულ ნაწილს არ უნდა გასცდეს.
    const halfWidth = (this.text.width / 2 + PADDING) * scale + GAP;
    this.view
      .setScale(scale)
      .setPosition(
        Math.max(Math.min(x, worldView.right - halfWidth), worldView.left + halfWidth),
        Math.max(top - GAP, worldView.top + height + GAP) - height / 2,
      )
      .setVisible(true);
  }

  hide() {
    this.view.setVisible(false);
  }

  write(word) {
    this.word = word;
    this.text.setText(word);
    const width = this.text.width + PADDING * 2;
    const board = [-width / 2, -HEIGHT / 2, width, HEIGHT, RADIUS];
    this.board
      .clear()
      .fillStyle(0xd9d5cb)
      .fillRoundedRect(...board)
      .lineStyle(4, 0x6f6d69)
      .strokeRoundedRect(...board);
  }
}

export default Inscription;

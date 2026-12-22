import { IS_CALM } from "./sceneArt";

// სად უჭირავს პერსონაჟს და სად კიდია ცხენზე: ფეხების წერტილიდან, მარჯვნივ მიმავალს.
const ARMS = { x: 14, y: -17 };
const SADDLE = { x: -34, y: -46 };

// სად დგას პერსონაჟი მოწველისას: ძროხის წერტილიდან.
const MILKER = { x: -66, y: 26 };
// რძის ორი ჭავლი ცურიდან კასრამდე.
const STREAMS = [-34, -25];
const STREAM = { top: -11, length: 14, time: 170, repeat: 5 };
// სავსე კასრის თავზე რძის სიტყვა წერია, ამიტომ მისი სახელი ქვემოთ ჩადის.
const LABEL_DROP = 40;

/**
 * Barrel
 * კასრი, რომელსაც სახელი უკვე აწერია: დევს, პერსონაჟს მიაქვს, ძროხასთან კი რძით ივსება
 * და იქვე რჩება.
 */
class Barrel {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.isCarried = false;
    this.isLying = true;
  }

  take() {
    this.isCarried = true;
    this.isLying = false;
    this.item.obstacle.body.enable = false;
    this.item.label.setVisible(false);
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  update() {
    if (!this.isCarried) return;
    const { hero, horse } = this.scene;
    const isRiding = Boolean(horse?.isRidden);
    const { x, y } = isRiding ? SADDLE : ARMS;
    const isFlipped = isRiding ? horse.view.scaleX < 0 : hero.sprite.flipX;
    // პირდაპირ ან ზურგით მდგომს კასრი შუაში უჭირავს.
    const side = isRiding || hero.view.includes("side") ? 1 : 0;
    // ზურგიდან კასრს ტანი ფარავს.
    const isBehind = !isRiding && hero.view.endsWith("up");
    this.item.picture.setPosition(hero.x + (isFlipped ? -x : x) * side, hero.y + y).setDepth(hero.y + (isBehind ? -0.5 : 0.5));
  }

  /**
   * @param {object} cow
   * @param {{ x: number, y: number }} spot - სად დაიდგას კასრი
   * @param {() => void} onFull
   */
  milk(cow, spot, onFull) {
    const { scene, item } = this;
    this.isCarried = false;
    scene.moveItem(item, spot);
    item.label.setY(spot.y + LABEL_DROP).setVisible(true);
    scene.hero.place({ x: cow.x + MILKER.x, y: cow.y + MILKER.y });
    scene.hero.view = "side";

    if (IS_CALM) {
      onFull();
      return;
    }
    const { top, length, time, repeat } = STREAM;
    STREAMS.forEach((x, index) => {
      const stream = scene.add
        .rectangle(cow.x + x, cow.y + top, 2.5, length, 0xffffff)
        .setOrigin(0.5, 0)
        .setDepth(spot.y + 0.5)
        .setScale(1, 0);
      scene.tweens.add({
        targets: stream,
        scaleY: 1,
        duration: time,
        delay: index * time,
        yoyo: true,
        repeat,
        onComplete: () => {
          stream.destroy();
          // მეორე ჭავლი ბოლოს წყდება.
          if (index === STREAMS.length - 1) onFull();
        },
      });
    });
  }
}

export default Barrel;

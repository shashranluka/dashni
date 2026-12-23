import { holdInArms } from "./holdInArms";
import { IS_CALM } from "./sceneArt";

// სად დგას პერსონაჟი მოწველისას: ძროხის წერტილიდან.
const MILKER = { x: -66, y: 26 };
// რძის ორი ჭავლი ცურიდან კასრამდე.
const STREAMS = [-34, -25];
const STREAM = { top: -11, length: 14, time: 170, repeat: 5 };
// სავსე კასრის თავზე რძის სიტყვა წერია, ამიტომ მისი სახელი ქვემოთ ჩადის.
const LABEL_DROP = 40;

/**
 * Barrel
 * კასრი: დევს, პერსონაჟს მიაქვს, ძროხასთან რძით ივსება და ფარდულში ისევ იცლება. ცარიელი და
 * სავსე ორი სხვადასხვა საგანია, თავისი სიტყვებით; item ისაა, რომელიც ახლა ჩანს.
 */
class Barrel {
  constructor(scene, empty, full) {
    this.scene = scene;
    this.empty = empty;
    this.full = full;
    this.item = empty;
    this.isCarried = false;
    this.isFilling = false;
    this.isUsed = false;
  }

  /** შეუძლია თუ არა პერსონაჟს მისი აღება. */
  canTake(id) {
    return this.item.id === id && !this.isCarried && !this.isFilling && !this.isUsed;
  }

  carries(id) {
    return this.item.id === id && this.isCarried;
  }

  take() {
    this.isCarried = true;
    this.item.obstacle.body.enable = false;
    [this.empty, this.full].forEach(({ label }) => label.setVisible(false));
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  update() {
    if (this.isCarried) holdInArms(this.scene, this.item);
  }

  /**
   * @param {object} cow
   * @param {() => void} onFull
   */
  milk(cow, onFull) {
    const { scene, empty, full: spot } = this;
    this.isCarried = false;
    this.isFilling = true;
    scene.moveItem(empty, spot);
    empty.label.setY(spot.y + LABEL_DROP).setVisible(true);
    scene.hero.place({ x: cow.x + MILKER.x, y: cow.y + MILKER.y });
    scene.hero.view = "side";

    // ცარიელი კასრის ნაცვლად იმავე ადგილას სავსე ჩანს.
    const fill = () => {
      empty.picture.setVisible(false);
      this.item = this.full;
      this.isFilling = false;
      onFull();
    };
    if (IS_CALM) {
      fill();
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
          if (index === STREAMS.length - 1) fill();
        },
      });
    });
  }

  /** რძე სადღვებში ისხმება, ცარიელი კასრი კი spot-ზე რჩება. */
  pour(spot) {
    const { scene, empty, full } = this;
    this.isCarried = false;
    this.isUsed = true;
    this.item = empty;
    full.picture.setVisible(false);
    scene.moveItem(empty, spot);
    empty.picture.setVisible(true);
    empty.label.setVisible(true);
  }
}

export default Barrel;

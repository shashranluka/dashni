import { holdInArms } from "./holdInArms";
import { IS_CALM } from "./sceneArt";

const STREAM = { time: 170, repeat: 5 };
// სავსე კასრის თავზე რძის სიტყვა წერია, ამიტომ მისი სახელი ქვემოთ ჩადის.
const LABEL_DROP = 40;

/**
 * Barrel
 * კასრი: დევს, პერსონაჟს მიაქვს, ძროხასთან ან ცხვართან რძით ივსება და მერე ისევ იცლება. ცარიელი
 * და სავსე ორი სხვადასხვა საგანია; item ისაა, რომელიც ახლა ჩანს. ცარიელს მთაში სიტყვა არ აწერია.
 */
class Barrel {
  constructor(scene, empty, full) {
    this.scene = scene;
    this.empty = empty;
    this.full = full;
    this.item = empty;
    this.isCarried = false;
    this.isFilling = false;
    // მოსაწველთან დგას და ჯერ სავსე არ არის.
    this.isStanding = false;
    this.isUsed = false;
  }

  /** შეუძლია თუ არა პერსონაჟს მისი აღება. */
  canTake(id) {
    return this.item.id === id && !this.isCarried && !this.isFilling && !this.isStanding && !this.isUsed;
  }

  carries(id) {
    return this.item.id === id && this.isCarried;
  }

  take() {
    this.isCarried = true;
    this.item.obstacle.body.enable = false;
    [this.empty, this.full].forEach(({ label }) => label?.setVisible(false));
  }

  // კადრის ბოლოს: პერსონაჟი უკვე ახალ ადგილზეა.
  update() {
    if (this.isCarried) holdInArms(this.scene, this.item);
  }

  /**
   * @param {object} animal
   * @param {{ milker: { x: number, y: number }, streams: number[], top: number, length: number }} pose -
   *   ცხოველის წერტილიდან: სად დგას მწველავი და სად ჩამოდის რძის ჭავლები ცურიდან კასრამდე
   * @param {() => void} onDone
   * @param {boolean} isEnough - კასრი ამით ივსება
   */
  milk(animal, { milker, streams, top, length }, onDone, isEnough = true) {
    const { scene, empty, full: spot } = this;
    this.isCarried = false;
    this.isFilling = true;
    scene.moveItem(empty, spot);
    empty.label?.setY(spot.y + LABEL_DROP).setVisible(true);
    scene.hero.place({ x: animal.x + milker.x, y: animal.y + milker.y });
    scene.hero.view = "side";
    scene.hero.sprite.setFlipX(false);

    // ცარიელი კასრის ნაცვლად იმავე ადგილას სავსე ჩანს.
    const fill = () => {
      this.isFilling = false;
      this.isStanding = !isEnough;
      if (isEnough) {
        empty.picture.setVisible(false);
        this.item = this.full;
      }
      onDone();
    };
    if (IS_CALM) {
      fill();
      return;
    }
    const { time, repeat } = STREAM;
    streams.forEach((x, index) => {
      const stream = scene.add
        .rectangle(animal.x + x, animal.y + top, 2.5, length, 0xffffff)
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
          if (index === streams.length - 1) fill();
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
    empty.label?.setVisible(true);
  }
}

export default Barrel;

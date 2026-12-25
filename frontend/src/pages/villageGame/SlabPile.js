import { ART_SCALE, BASELINE } from "./sceneArt";

// ყოველი შემდეგი ქვა წინაზე ამდენით მაღლა დევს და ოდნავ გვერდზეა გაწეული.
export const RISE = 7;
const SHIFTS = [0, 3, -2];

/** ერთმანეთზე დაწყობილი ქვები: კლდესთან, მიწაზე, ან ბიჭის ხელში. */
class SlabPile {
  constructor(scene, size) {
    this.count = 0;
    this.slabs = Array.from({ length: size }, (_, index) =>
      scene.add
        .image(SHIFTS[index % SHIFTS.length], -index * RISE, "block")
        .setOrigin(0.5, BASELINE)
        .setScale(1 / ART_SCALE)
        .setVisible(false),
    );
    this.picture = scene.add.container(0, 0, this.slabs);
  }

  get top() {
    return this.slabs[this.count - 1];
  }

  resize(count) {
    this.count = count;
    this.slabs.forEach((slab, index) => slab.setVisible(index < count));
  }
}

export default SlabPile;

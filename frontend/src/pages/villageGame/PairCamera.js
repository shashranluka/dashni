// ამაზე მეტად კამერა უკან არ იწევს: პერსონაჟები ძალიან დაპატარავდებოდნენ.
const MIN_ZOOM = 0.65;
// კამერა ფეხებს კი არა, ტანს უყურებს: ის ფეხებიდან ამდენით მაღლაა.
const BODY_HEIGHT = 45;
// რამდენი ადგილი უნდა დარჩეს ტანიდან კადრის კიდემდე. ზემოთ თავი უნდა ჩაეტიოს.
const MARGIN = { x: 60, y: 75 };
const FOLLOW_EASE = 0.12;
const ZOOM_EASE = 0.08;

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * PairCamera
 * კამერა ორ პერსონაჟს შორის დგას და ორივეს კადრში ინარჩუნებს: როცა ერთმანეთს
 * შორდებიან, უკან იწევს. zoom 1 ნიშნავს, რომ რუკის ერთეული ერთი CSS პიქსელია.
 */
class PairCamera {
  constructor(camera, heroes, size, pixelRatio) {
    this.camera = camera;
    this.heroes = heroes;
    this.size = size;
    // canvas ეკრანის ნამდვილ პიქსელებშია, რუკა კი CSS პიქსელებში.
    this.pixelRatio = pixelRatio;
    this.focus = this.middle();
    camera
      .setZoom(pixelRatio)
      .setBounds(0, 0, size.width, size.height)
      .startFollow(this.focus, false, FOLLOW_EASE, FOLLOW_EASE);
  }

  middle() {
    const [a, b] = this.heroes;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - BODY_HEIGHT };
  }

  // რუკის რამხელა ნაწილი ჩანს.
  viewAt(zoom) {
    const { camera, pixelRatio } = this;
    return { width: camera.width / pixelRatio / zoom, height: camera.height / pixelRatio / zoom };
  }

  // რუკაზე პატარა ადგილას (სახლში) კამერა იქამდე იწევს უკან, სანამ კიდეებს მიაღწევს.
  farthestZoom() {
    const { width, height } = this.viewAt(1);
    return Math.min(Math.max(MIN_ZOOM, width / this.size.width, height / this.size.height), 1);
  }

  fittingZoom() {
    const [a, b] = this.heroes;
    const { width, height } = this.viewAt(1);
    const zoom = Math.min(
      width / (Math.abs(a.x - b.x) + MARGIN.x * 2),
      height / (Math.abs(a.y - b.y) + MARGIN.y * 2),
    );
    return clamp(zoom, this.farthestZoom(), 1);
  }

  /** რამდენად შეიძლება პერსონაჟები ერთმანეთს დაშორდნენ, რომ ორივე კადრში დარჩეს. */
  reach() {
    const { width, height } = this.viewAt(this.farthestZoom());
    return {
      x: width >= this.size.width ? Infinity : width - MARGIN.x * 2,
      y: height >= this.size.height ? Infinity : height - MARGIN.y * 2,
    };
  }

  /** მიმართულებიდან იმ ღერძს შლის, რომლითაც პერსონაჟი კადრს გასცდებოდა. */
  keepInView(hero, direction) {
    const other = this.heroes.find((one) => one !== hero);
    const reach = this.reach();
    const limit = (axis) => {
      const gap = hero[axis] - other[axis];
      const isLeaving = gap * direction[axis] > 0 && Math.abs(gap) >= reach[axis];
      return isLeaving ? 0 : direction[axis];
    };
    return { x: limit("x"), y: limit("y") };
  }

  update() {
    Object.assign(this.focus, this.middle());
    const zoom = this.camera.zoom / this.pixelRatio;
    this.camera.setZoom((zoom + (this.fittingZoom() - zoom) * ZOOM_EASE) * this.pixelRatio);
  }
}

export default PairCamera;

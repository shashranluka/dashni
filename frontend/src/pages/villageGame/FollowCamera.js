// ამაზე მეტად კამერა უკან არ იწევს: ყველაფერი ძალიან დაპატარავდებოდა.
const MIN_ZOOM = 0.65;
// უღელტეხილზე კამერა ამდენად იწევს უკან, რომ ხედი გაიშალოს და სიმაღლე იგრძნობოდეს.
const SUMMIT_ZOOM = 0.72;
// კამერა ფეხებს კი არა, ტანს უყურებს: ის ფეხებიდან ამდენით მაღლაა.
const BODY_HEIGHT = 45;
// რამდენი ადგილი უნდა დარჩეს კადრის კიდემდე. ზემოთ თავი უნდა ჩაეტიოს.
const MARGIN = { x: 70, y: 75 };
// კადრს ამდენით გაცდენილ დამხმარეს კამერა ჯერ კიდევ უყურებს.
const TOLERANCE = 40;
const FOLLOW_EASE = 0.12;
const ZOOM_EASE = 0.08;

/**
 * FollowCamera
 * კამერა პერსონაჟს მიჰყვება. თუ დამხმარე კადრს სცდება, ჯერ მისკენ იწევს, მერე კი
 * უკან, რომ ორივე ჩანდეს. zoom 1 ნიშნავს, რომ რუკის ერთეული ერთი CSS პიქსელია.
 */
class FollowCamera {
  constructor(camera, hero, { view, climb = () => 0 }, pixelRatio) {
    this.camera = camera;
    this.hero = hero;
    this.climb = climb;
    // canvas ეკრანის ნამდვილ პიქსელებშია, რუკა კი CSS პიქსელებში.
    this.pixelRatio = pixelRatio;
    this.focus = { x: hero.x, y: hero.y - BODY_HEIGHT };
    // view-ს გარეთ მიწა დახატული არ არის და კამერაც იქ ვერ გადის.
    camera
      .setZoom(pixelRatio)
      .setBounds(view.x, view.y, view.width, view.height)
      .startFollow(this.focus, false, FOLLOW_EASE, FOLLOW_EASE);
  }

  /** რამდენად შეიძლება დამხმარე პერსონაჟს დაშორდეს, რომ ორივე კადრში დარჩეს. */
  reachAt(zoom) {
    const { camera, pixelRatio } = this;
    return {
      x: camera.width / pixelRatio / zoom - MARGIN.x * 2,
      y: camera.height / pixelRatio / zoom - MARGIN.y * 2,
    };
  }

  gapTo({ x, y }) {
    return { x: x - this.hero.x, y: y - this.hero.y };
  }

  canSee(helper) {
    const gap = this.gapTo(helper);
    const reach = this.reachAt(MIN_ZOOM);
    return Math.abs(gap.x) <= reach.x + TOLERANCE && Math.abs(gap.y) <= reach.y + TOLERANCE;
  }

  /** მიმართულებიდან იმ ღერძს შლის, რომლითაც დამხმარე კადრს გასცდებოდა. */
  keepInView(helper, direction) {
    const gap = this.gapTo(helper);
    const reach = this.reachAt(MIN_ZOOM);
    const limit = (axis) => {
      const isLeaving = gap[axis] * direction[axis] > 0 && Math.abs(gap[axis]) >= reach[axis];
      return isLeaving ? 0 : direction[axis];
    };
    return { x: limit("x"), y: limit("y") };
  }

  // მანძილი, რომელიც zoom 1-ზე ვერ ეტევა, რამდენჯერ უნდა დაპატარავდეს.
  zoomFor(gap) {
    const near = this.reachAt(1);
    const zoomOn = (axis) => (near[axis] + MARGIN[axis] * 2) / (Math.abs(gap[axis]) + MARGIN[axis] * 2);
    return Math.max(Math.min(zoomOn("x"), zoomOn("y"), 1), MIN_ZOOM);
  }

  /** @param {{ x: number, y: number } | null} helper */
  update(helper) {
    const gap = helper && this.canSee(helper) ? this.gapTo(helper) : { x: 0, y: 0 };
    const viewZoom = 1 - this.climb(this.hero) * (1 - SUMMIT_ZOOM);
    const wantedZoom = Math.min(this.zoomFor(gap), viewZoom);
    const reach = this.reachAt(wantedZoom);
    // სანამ დამხმარე ისედაც ჩანს, კამერა პერსონაჟზე რჩება.
    const shift = (axis) => Math.sign(gap[axis]) * Math.max(Math.abs(gap[axis]) - reach[axis] / 2, 0);

    this.focus.x = this.hero.x + shift("x");
    this.focus.y = this.hero.y - BODY_HEIGHT + shift("y");
    const zoom = this.camera.zoom / this.pixelRatio;
    this.camera.setZoom((zoom + (wantedZoom - zoom) * ZOOM_EASE) * this.pixelRatio);
  }
}

export default FollowCamera;

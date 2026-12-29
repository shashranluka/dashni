import { IS_CALM } from "./sceneArt";

// ამაზე მეტად კამერა უკან არ იწევს: ყველაფერი ძალიან დაპატარავდებოდა. ტელეფონზე ჩვეულებრივი
// zoom ისედაც პატარაა და იქ LEAST_ZOOM აჩერებს.
const MIN_ZOOM = 0.65;
const LEAST_ZOOM = 0.5;
// ამაზე დიდ ეკრანზე თამაში მხოლოდ გაშლილია. ზედმეტი ადგილი შუაზე იყოფა: ნახატიც
// დიდდება და ხედიც ფართოვდება.
const USUAL_SIZE = { width: 1200, height: 680 };
// ტელეფონზე კამერა უკან იწევს, რომ კადრში რუკის სულ ცოტა ამდენი ერთეული ჩანდეს.
const LEAST_SEEN = { width: 560, height: 450 };
// უღელტეხილზე კამერა ამდენად იწევს უკან, რომ ხედი გაიშალოს და სიმაღლე იგრძნობოდეს.
const SUMMIT_ZOOM = 0.72;
// მოთამაშეს ჩვეულებრივი zoom ამ ფარგლებში შეუძლია შეცვალოს.
const NEAREST = 1.5;
const FARTHEST = 0.6;
// კამერა ფეხებს კი არა, ტანს უყურებს: ის ფეხებიდან ამდენით მაღლაა.
const BODY_HEIGHT = 45;
// რამდენი ადგილი უნდა დარჩეს კადრის კიდემდე. ზემოთ თავი უნდა ჩაეტიოს.
const MARGIN = { x: 70, y: 75 };
// კადრს ამდენით გაცდენილ დამხმარეს კამერა ჯერ კიდევ უყურებს.
const TOLERANCE = 40;
const FOLLOW_EASE = 0.12;
const ZOOM_EASE = 0.08;
// როცა კამერას თვითონ მოთამაშე სწევს, ის ხელს უნდა მიჰყვეს.
const CHOICE_EASE = 0.25;
const SETTLED = 0.004;

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

/**
 * FollowCamera
 * კამერა პერსონაჟს მიჰყვება. თუ დამხმარე კადრს სცდება, ჯერ მისკენ იწევს, მერე კი
 * უკან, რომ ორივე ჩანდეს. zoom 1 ნიშნავს, რომ რუკის ერთეული ერთი CSS პიქსელია.
 * MIN_ZOOM, NEAREST და FARTHEST ეკრანისთვის ჩვეულებრივ zoom-ზე მრავლდება, SUMMIT_ZOOM კი იმაზე,
 * რომელიც მოთამაშემ აირჩია.
 */
class FollowCamera {
  constructor(camera, hero, { view, climb = () => 0 }, pixelRatio, choice) {
    this.camera = camera;
    this.hero = hero;
    this.view = view;
    this.climb = climb;
    // canvas ეკრანის ნამდვილ პიქსელებშია, რუკა კი CSS პიქსელებში.
    this.pixelRatio = pixelRatio;
    this.choice = choice;
    this.isChanging = false;
    this.sight = null;
    this.focus = { x: hero.x, y: hero.y - BODY_HEIGHT };
    // view-ს გარეთ მიწა დახატული არ არის და კამერაც იქ ვერ გადის.
    camera
      .setZoom(this.limits().chosen * pixelRatio)
      .setBounds(view.x, view.y, view.width, view.height)
      .startFollow(this.focus, false, FOLLOW_EASE, FOLLOW_EASE);
  }

  /**
   * რა zoom შეესაბამება ეკრანის ზომას: usual ჩვეულებრივ, chosen მოთამაშის არჩევანით, nearest და
   * farthest მისი არჩევანის საზღვრები, least ყველაზე შორიდან, როცა კამერა თვითონ იწევს უკან, და
   * cover, რომ view ეკრანს ავსებდეს.
   */
  limits() {
    const { camera, view, pixelRatio } = this;
    const width = camera.width / pixelRatio;
    const height = camera.height / pixelRatio;
    const cover = Math.max(width / view.width, height / view.height);
    const growth = Math.min(width / USUAL_SIZE.width, height / USUAL_SIZE.height);
    const smallness = Math.min(width / LEAST_SEEN.width, height / LEAST_SEEN.height, 1);
    const usual = Math.max(Math.sqrt(growth), smallness, cover);
    const nearest = usual * NEAREST;
    const farthest = Math.max(usual * FARTHEST, cover);
    const chosen = clamp(usual * this.choice.closeness, farthest, nearest);
    const least = Math.max(Math.min(Math.max(usual * MIN_ZOOM, Math.min(usual, LEAST_ZOOM)), chosen), cover);
    return { usual, nearest, farthest, chosen, least, cover };
  }

  /** მოთამაშე კამერას აახლოებს ან, თუ factor 1-ზე ნაკლებია, აშორებს. */
  zoomBy(factor) {
    const { usual, nearest, farthest, chosen } = this.limits();
    const next = clamp(chosen * factor, farthest, nearest);
    // სახლში კამერა შორს ვერ მიდის. იქ ამაოდ დაშორებამ ეზოში არჩეული სიმაღლე არ უნდა შეცვალოს.
    if (next === chosen) return;
    this.choice.closeness = next / usual;
    this.isChanging = true;
  }

  // ბოლომდეა თუ არა კამერა მიახლოებული ან დაშორებული.
  end({ nearest, farthest, chosen }) {
    if (chosen > nearest - SETTLED) return "near";
    return chosen < farthest + SETTLED ? "far" : null;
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
    const reach = this.reachAt(this.limits().least);
    return Math.abs(gap.x) <= reach.x + TOLERANCE && Math.abs(gap.y) <= reach.y + TOLERANCE;
  }

  /** მიმართულებიდან იმ ღერძს შლის, რომლითაც დამხმარე კადრს გასცდებოდა. */
  keepInView(helper, direction) {
    const gap = this.gapTo(helper);
    const reach = this.reachAt(this.limits().least);
    const limit = (axis) => {
      const isLeaving = gap[axis] * direction[axis] > 0 && Math.abs(gap[axis]) >= reach[axis];
      return isLeaving ? 0 : direction[axis];
    };
    return { x: limit("x"), y: limit("y") };
  }

  /**
   * პერსონაჟის ნაცვლად ამ ადგილს უყურებს, null-ის მერე კი ისევ პერსონაჟს.
   *
   * @param {{ x: number, y: number } | null} sight - შეიძლება მოძრაობდეს: კამერა მიჰყვება
   */
  lookAt(sight) {
    this.sight = sight;
    const { x, y } = sight ?? this.hero;
    if (IS_CALM) this.camera.centerOn(x, y - BODY_HEIGHT);
  }

  // რა zoom-ზე ჩაეტევა კადრში ეს მანძილი.
  zoomFor(gap) {
    const near = this.reachAt(1);
    const zoomOn = (axis) => (near[axis] + MARGIN[axis] * 2) / (Math.abs(gap[axis]) + MARGIN[axis] * 2);
    return Math.min(zoomOn("x"), zoomOn("y"));
  }

  /** @param {{ x: number, y: number } | null} helper */
  update(helper) {
    const gap = helper && !this.sight && this.canSee(helper) ? this.gapTo(helper) : { x: 0, y: 0 };
    const limits = this.limits();
    const { chosen, least, cover } = limits;
    const viewZoom = chosen * (1 - this.climb(this.hero) * (1 - SUMMIT_ZOOM));
    const wantedZoom = Math.max(Math.min(this.zoomFor(gap), viewZoom), least);
    const reach = this.reachAt(wantedZoom);
    // სანამ დამხმარე ისედაც ჩანს, კამერა პერსონაჟზე რჩება.
    const shift = (axis) => Math.sign(gap[axis]) * Math.max(Math.abs(gap[axis]) - reach[axis] / 2, 0);

    const { x, y } = this.sight ?? this.hero;
    this.focus.x = x + shift("x");
    this.focus.y = y - BODY_HEIGHT + shift("y");
    const zoom = this.camera.zoom / this.pixelRatio;
    const ease = this.isChanging ? CHOICE_EASE : ZOOM_EASE;
    this.camera.setZoom(Math.max(zoom + (wantedZoom - zoom) * ease, cover) * this.pixelRatio);

    this.choice.setEnd(this.end(limits));
    if (this.isChanging && Math.abs(wantedZoom - zoom) < SETTLED) {
      this.isChanging = false;
      this.choice.save();
    }
  }
}

export default FollowCamera;

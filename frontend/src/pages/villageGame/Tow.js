const ROPE = 84;
export const ROPE_STYLE = { width: 3, color: 0x8a6a3c };
// თოკი ტვირთის ბოლოდან ცოტა შიგნით ებმის.
export const KNOT = 6;
// ტვირთის შუა მიწიდან ამდენით მაღლაა.
export const LOAD_RISE = 11;

/**
 * Tow
 * რასაც ცხენი თოკით მიათრევს: მორი ან დათლილი ძელები. სულ ერთია, პერსონაჟი ზედ ზის თუ გვერდით
 * მიჰყავს. ერთდროულად მხოლოდ ერთი აბია.
 */
class Tow {
  constructor(scene) {
    this.scene = scene;
    this.load = null;
    // ტვირთი ცხენს აღარ მიჰყვება: თოკით მხოლოდ უჭირავს, სანამ მას მეორე მხრიდან ქაჩავენ.
    this.isHeld = false;
    this.rope = scene.add.graphics();
    scene.jobs.filter(({ isTowed }) => isTowed).forEach(({ picture, y }) => picture.setOrigin(0.5).setY(y - LOAD_RISE));
  }

  // მორი გრძელია: ცხენი მის უახლოეს ბოლოსთან უნდა იდგეს.
  canTie({ x, y, body }) {
    const { done, horse } = this.scene;
    const half = body.width / 2;
    const end = Math.min(Math.max(horse.spot.x, x - half), x + half);
    return done.has("horse") && !this.load && horse.isNear({ x: end, y });
  }

  /** ცხენი პერსონაჟთან ახლოსაა და ტვირთის მოხსნა შეიძლება. */
  get canUntie() {
    const { hero, horse } = this.scene;
    return Boolean(this.load) && horse.isNear(hero);
  }

  tie(load) {
    this.load = load;
  }

  hold() {
    this.isHeld = true;
  }

  untie() {
    const { load } = this;
    this.load = null;
    this.isHeld = false;
    this.rope.clear();
    return load;
  }

  // კადრის ბოლოს, როცა ცხენი უკვე ახალ ადგილზეა.
  settle() {
    if (!this.load) return;
    if (this.isHeld) this.drawHeld();
    else this.drag();
  }

  // მორი გზისა და ხიდის დონეზეა: ზემოდან ყველა ეფარება.
  drawHeld() {
    const { load } = this;
    const horse = this.scene.horse.spot;
    load.picture.setPosition(load.x, load.y - LOAD_RISE).setDepth(0.5);
    // ცხენი ტვირთისკენ იხედება და თოკი მკერდთან აბია.
    this.drawRope(horse, { x: horse.x - 38, y: horse.y - 50 }, { x: load.x + load.body.width / 2 - KNOT, y: load.y - LOAD_RISE });
  }

  // ტვირთი თოკის სიგრძეზე მიჰყვება და ყოველთვის ცხენისკენაა მიმართული.
  drag() {
    const { load } = this;
    const horse = this.scene.horse.spot;
    const half = load.body.width / 2 - KNOT;
    const distance = Math.hypot(horse.x - load.x, horse.y - load.y) || 1;
    const [dx, dy] = [(horse.x - load.x) / distance, (horse.y - load.y) / distance];
    const slack = Math.max(distance - ROPE - half, 0);
    load.x += dx * slack;
    load.y += dy * slack;

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    // თავდაყირა რომ არ ამოტრიალდეს, მარცხნივ მიმავალი ნახატი ნახევარ ბრუნს აკლებს.
    const turned = Math.abs(angle) > 90 ? angle - 180 * Math.sign(angle) : angle;
    load.picture.setPosition(load.x, load.y - LOAD_RISE).setAngle(turned).setDepth(load.y);
    this.drawRope(
      horse,
      { x: horse.x - dx * 30, y: horse.y - 34 - dy * 10 },
      { x: load.x + dx * half, y: load.y - LOAD_RISE + dy * half },
    );
  }

  drawRope(horse, hitch, knot) {
    this.rope
      .clear()
      .lineStyle(ROPE_STYLE.width, ROPE_STYLE.color)
      .lineBetween(hitch.x, hitch.y, knot.x, knot.y)
      .setDepth(horse.y + (this.load.y > horse.y ? 0.5 : -0.5));
  }
}

export default Tow;

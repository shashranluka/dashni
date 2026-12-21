import { createPathField } from "./pathField";
import { turnTo } from "./sheets";

const MAX_SPEED = 480;
// პერსონაჟის წინ რამდენი უჯრით მიდის, როცა გზას აჩვენებს.
const LEAD_STEPS = 11;
const SIDE_DISTANCE = 52;

// ადგილიდან მაშინ იძვრის, როცა მიზანი RUN_FROM-ზე შორსაა, და STOP_AT-თან ჩერდება.
// ეს ზღვრები რომ ერთი იყოს, მიზანთან მისული ძაღლი შეკრთებოდა ხოლმე.
const RUN_FROM = 26;
const STOP_AT = 7;
// რამდენ მილიწამში აღწევს სრულ სიჩქარეს: ერთბაშად არ იძვრის და არ ჩერდება.
const EASE_TIME = 110;
// ამაზე ნელა უკვე დგას.
const STANDING_SPEED = 25;
// სიჩქარე, რომელზეც სირბილის კადრები ბუნებრივად ერგება ფეხების ნაბიჯს.
const RUN_PACE = 230;
// ხედს ამაზე ხშირად არ იცვლის (მილიწამი), თორემ მოხვევისას ნახატი ციმციმებდა.
const TURN_PAUSE = 180;

/**
 * DogGuide
 * ძაღლი, რომელსაც სახელი უკვე აწერია: ვინც დაარქვა, იმას თან დაჰყვება და უახლოესი
 * წაუკითხავი ქვისკენ მიუძღვება. როცა ყველა ქვა წაკითხულია, უბრალოდ გვერდით დადის.
 */
class DogGuide {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.hero = null;
    this.isFollowing = false;
    this.isRunning = false;
    this.turn = "";
    this.sinceTurn = 0;
    this.velocity = { x: 0, y: 0 };
    this.pathTo = null;
  }

  start(hero) {
    this.hero = hero;
    this.isFollowing = true;
    this.item.obstacle.body.enable = false;
    this.chooseStone();
  }

  stop() {
    this.isFollowing = false;
    this.isRunning = false;
    this.velocity = { x: 0, y: 0 };
    this.pathTo = null;
    this.turn = "";
    this.stand();
    this.item.picture.setFlipX(false);
  }

  // ყოველი წაკითხული ქვის შემდეგ თავიდან ირჩევს, რომელია ახლა ყველაზე ახლოს.
  chooseStone() {
    if (!this.isFollowing) return;

    const { hero } = this;
    const { stones, readIds, obstacles, place } = this.scene;
    const distance = ({ x, y }) => Math.hypot(x - hero.x, y - hero.y);
    const unread = stones.filter(({ id }) => !readIds.has(id)).sort((a, b) => distance(a) - distance(b));
    const bodies = obstacles.getChildren().map(({ body }) => body).filter(({ enable }) => enable);

    this.pathTo = null;
    // სანამ ხიდი ჩატეხილია, გაღმა დარჩენილ ქვებამდე გზა არ არის: მათ გამოვტოვებთ.
    for (const stone of unread) {
      const pathTo = createPathField(place.size, bodies, stone);
      if (pathTo(hero, 0)) {
        this.pathTo = pathTo;
        return;
      }
    }
  }

  update(delta) {
    if (!this.isFollowing) return;

    const { hero, item, velocity } = this;
    const beside = { x: hero.x + (item.x < hero.x ? -SIDE_DISTANCE : SIDE_DISTANCE), y: hero.y + 2 };
    const goal = this.pathTo?.(hero, LEAD_STEPS) ?? beside;

    const dx = goal.x - item.x;
    const dy = goal.y - item.y;
    const distance = Math.hypot(dx, dy);
    if (distance > RUN_FROM) this.isRunning = true;
    if (distance < STOP_AT) this.isRunning = false;

    // რაც უფრო ჩამორჩა, მით უფრო სწრაფად გარბის.
    const pull = this.isRunning ? Math.min(distance * 5, MAX_SPEED) / distance : 0;
    const ease = Math.min(delta / EASE_TIME, 1);
    velocity.x += (dx * pull - velocity.x) * ease;
    velocity.y += (dy * pull - velocity.y) * ease;

    const speed = Math.hypot(velocity.x, velocity.y);
    if (speed < STANDING_SPEED && !this.isRunning) {
      // გაჩერებული პერსონაჟს უყურებს.
      this.lookAt(hero.x - item.x, hero.y - item.y, delta);
      this.stand();
      item.picture.setFlipX(hero.x < item.x);
      return;
    }
    this.scene.moveItem(item, {
      x: item.x + (velocity.x * delta) / 1000,
      y: item.y + (velocity.y * delta) / 1000,
    });
    if (Math.abs(velocity.x) > STANDING_SPEED) item.picture.setFlipX(velocity.x < 0);
    this.lookAt(velocity.x, velocity.y, delta);
    this.scene.playStep(item.picture, `dog-run${this.turn}`);
    item.picture.anims.timeScale = Math.min(Math.max(speed / RUN_PACE, 0.6), 1.6);
  }

  lookAt(dx, dy, delta) {
    this.sinceTurn += delta;
    const turn = turnTo(dx, dy, this.turn);
    if (turn === this.turn || this.sinceTurn < TURN_PAUSE) return;
    this.turn = turn;
    this.sinceTurn = 0;
  }

  stand() {
    this.item.picture.anims.timeScale = 1;
    this.scene.playIdle(this.item.picture, `dog-idle${this.turn}`);
  }
}

export default DogGuide;

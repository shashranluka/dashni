import { createPathField } from "./pathField";

const MAX_SPEED = 480;
// პერსონაჟის წინ რამდენი უჯრით მიდის, როცა გზას აჩვენებს.
const LEAD_STEPS = 11;
const SIDE_DISTANCE = 52;

/**
 * DogGuide
 * ძაღლი, რომელსაც სახელი უკვე აწერია: პერსონაჟს თან დაჰყვება და უახლოესი
 * წაუკითხავი ქვისკენ მიუძღვება. როცა ყველა ქვა წაკითხულია, უბრალოდ გვერდით დადის.
 */
class DogGuide {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.isFollowing = false;
    this.pathTo = null;
  }

  start() {
    this.isFollowing = true;
    this.item.obstacle.body.enable = false;
    this.chooseStone();
  }

  stop() {
    this.isFollowing = false;
    this.pathTo = null;
    this.item.picture.setFlipX(false).setAngle(0);
  }

  // ყოველი წაკითხული ქვის შემდეგ თავიდან ირჩევს, რომელია ახლა ყველაზე ახლოს.
  chooseStone() {
    if (!this.isFollowing) return;

    const { hero, stones, readIds, obstacles, place } = this.scene;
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

  update(time, delta) {
    if (!this.isFollowing) return;

    const { hero } = this.scene;
    const { item } = this;
    const beside = { x: hero.x + (item.x < hero.x ? -SIDE_DISTANCE : SIDE_DISTANCE), y: hero.y + 2 };
    const goal = this.pathTo?.(hero, LEAD_STEPS) ?? beside;

    const dx = goal.x - item.x;
    const dy = goal.y - item.y;
    const distance = Math.hypot(dx, dy);
    const isRunning = distance > 8;
    if (isRunning) {
      // რაც უფრო ჩამორჩა, მით უფრო სწრაფად გარბის.
      const step = Math.min((Math.min(distance * 5, MAX_SPEED) * delta) / 1000, distance);
      this.scene.moveItem(item, { x: item.x + (dx / distance) * step, y: item.y + (dy / distance) * step });
      if (Math.abs(dx) > 4) item.picture.setFlipX(dx < 0);
    }
    item.picture.setAngle(isRunning ? Math.sin(time / 60) * 4 : 0);
  }
}

export default DogGuide;

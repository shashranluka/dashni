import { ART_SCALE, BASELINE } from "./sceneArt";
import { framesOf, riderFrame, SHEETS, turnTo } from "./sheets";

// სად ზის მხედარი ცხენის ფეხების წერტილიდან და ჭენებისას რამდენად იხრება.
// second: რამდენით არის მეორე მხედარი პირველისგან დაშორებული. isNearer: მეორე
// ჩვენთან უფრო ახლოსაა და პირველის წინ იხატება.
const SEATS = {
  "": { x: -8, y: -56, lean: 4, second: { x: -24, y: 0 } },
  "-side-down": { x: -8, y: -56, lean: 4, second: { x: -21, y: -5 } },
  "-side-up": { x: -8, y: -56, lean: 4, second: { x: -21, y: 5, isNearer: true } },
  "-down": { x: 0, y: -60, lean: 0, second: { x: 17, y: -8 } },
  // ზურგიდან მხედარი ცხენის თავს ფარავს, ამიტომ ცხენის წინ იხატება.
  "-up": { x: 0, y: -52, lean: 0, isOnTop: true, second: { x: 17, y: 8, isNearer: true } },
};
// ჭენებისას მხედარი ცხენის ზურგთან ერთად ადის და ჩამოდის.
const BOUNCE = 3;
const RUN_FRAMES = SHEETS.horse.moves.run.length;

/**
 * HorseRide
 * ცხენზე ჯდომა. ორივე პერსონაჟი ეტევა: ვინც პირველი შეჯდა, ის მართავს.
 * ნამდვილი პერსონაჟები უჩინარდებიან, მათ ადგილას კი მხედრების ნახატები ჩანს.
 * სიარული და შეჯახებები უცვლელად პირველი პერსონაჟისაა.
 */
class HorseRide {
  constructor(scene, item) {
    this.scene = scene;
    this.item = item;
    this.riders = [];
    this.turn = "";

    this.horse = scene.add.sprite(0, 0, framesOf("horse"), 0);
    this.pictures = Object.fromEntries(
      scene.heroes.map(({ id }) => [id, scene.add.image(0, 0, framesOf(id), 0).setVisible(false)]),
    );
    const layers = [...Object.values(this.pictures), this.horse];
    layers.forEach((picture) => picture.setOrigin(0.5, BASELINE).setScale(1 / ART_SCALE));
    this.view = scene.add.container(0, 0, layers).setVisible(false);
  }

  carries(hero) {
    return this.riders.includes(hero);
  }

  isDrivenBy(hero) {
    return this.riders[0] === hero;
  }

  mount(hero) {
    const { scene, item, riders } = this;
    if (riders.length === 0) {
      item.obstacle.body.enable = false;
      this.view.setScale(item.picture.flipX ? -1 : 1, 1);
      this.showHorse(true);
      hero.place(item);
    } else {
      // მეორე მხედარი თვითონ აღარ დადის: ცხენს მიჰყავს.
      hero.sprite.body.enable = false;
    }
    riders.push(hero);
    hero.sprite.setVisible(false);
    this.pictures[hero.id].setVisible(true);
    this.update();
    scene.callbacks.onItemMove(item.id, null);
    this.reportRiders();
  }

  dismount(hero) {
    const [{ x, y }] = this.riders;
    this.riders = this.riders.filter((rider) => rider !== hero);
    this.standUp(hero, { x, y });

    const [driver] = this.riders;
    if (driver) this.takeReins(driver, { x, y });
    else this.park({ x, y });
    this.reportRiders();
  }

  /** ყველა ჩამოდის და ცხენი spot-ზე რჩება. */
  leaveAt(spot) {
    this.everyoneStandsUp();
    this.park(spot);
  }

  everyoneStandsUp() {
    const [driver] = this.riders;
    const spot = { x: driver.x, y: driver.y };
    this.riders.forEach((rider) => this.standUp(rider, spot));
    this.riders = [];
    this.reportRiders();
  }

  standUp(hero, spot) {
    this.takeReins(hero, spot);
    hero.sprite.setVisible(true);
    this.pictures[hero.id].setVisible(false);
  }

  // პერსონაჟი ისევ თვითონ მოძრაობს: ან ფეხით, ან როგორც ცხენის მმართველი.
  takeReins(hero, spot) {
    hero.sprite.body.enable = true;
    hero.moveTo(spot);
  }

  park({ x, y }) {
    const { scene, item } = this;
    this.showHorse(false);
    // ცხენი ცოტა უკან დგას, რომ ჩამომხტარი პერსონაჟი მის წინ გამოჩნდეს.
    scene.moveItem(item, { x, y: y - 2 });
    item.picture.setFlipX(this.view.scaleX < 0);
    scene.playIdle(item.picture, `horse-idle${this.turn}`);
    scene.callbacks.onItemMove(item.id, { x: item.x, y: item.y });
  }

  showHorse(isRidden) {
    this.view.setVisible(isRidden);
    this.item.picture.setVisible(!isRidden);
    this.item.label.setVisible(!isRidden);
  }

  reportRiders() {
    this.scene.callbacks.onRide(this.riders.map(({ id }) => id));
  }

  update() {
    const { item, horse, view } = this;
    const [driver, passenger] = this.riders;
    if (!driver) return;

    const { x, y, velocity } = driver;
    // მეორე პერსონაჟი აქ უნდა მოვიდეს, თუ შეჯდომა უნდა.
    item.x = x;
    item.y = y;
    passenger?.sprite.setPosition(x, y);
    // ჩამომხტარი პერსონაჟი იმავე წერტილში დგას და ცხენის წინ უნდა გამოჩნდეს.
    view.setPosition(x, y).setDepth(y - 1);

    const isRunning = velocity.x !== 0 || velocity.y !== 0;
    if (velocity.x !== 0) view.setScale(Math.sign(velocity.x), 1);
    if (isRunning) this.turn = turnTo(velocity.x, velocity.y, this.turn);

    if (!isRunning) {
      this.scene.playIdle(horse, `horse-idle${this.turn}`);
      this.seatRiders({ bounce: 0, sway: 0 });
      return;
    }
    this.scene.playStep(horse, `horse-run${this.turn}`);
    const phase = ((horse.anims.currentFrame.index - 1) / RUN_FRAMES) * Math.PI * 2;
    this.seatRiders({ bounce: Math.sin(phase) * BOUNCE, sway: SEATS[this.turn].lean + Math.cos(phase) * 3 });
  }

  // მხედრებს ცხენის ხედის მიხედვით სვამს. ორნი თუ არიან, ადგილს იყოფენ.
  seatRiders({ bounce, sway }) {
    const { horse, riders, turn, view } = this;
    const { x, y, isOnTop, second } = SEATS[turn];
    const isPair = riders.length > 1;

    const pictures = riders.map(({ id, description }, index) => {
      const shift = isPair ? index - 0.5 : 0;
      const picture = this.pictures[id];
      picture
        .setFrame(riderFrame(turn))
        .setPosition(x + second.x * shift, y + second.y * shift + bounce)
        .setAngle(sway);
      // ცხენის წინ დახატულ მხედარს ფეხები აღარ უჩანს: ისინი ცხენის გვერდებზეა.
      if (isOnTop) picture.setCrop(0, 0, picture.width, description.coatHeight * ART_SCALE);
      else picture.setCrop();
      return picture;
    });

    const fromFar = second.isNearer ? pictures : pictures.reverse();
    (isOnTop ? [horse, ...fromFar] : [...fromFar, horse]).forEach((picture) => view.bringToTop(picture));
  }

  reset() {
    if (this.riders.length) this.everyoneStandsUp();
    this.showHorse(false);
    this.turn = "";
    this.view.setScale(1);
    this.item.picture.setFlipX(false);
    this.scene.playIdle(this.item.picture, "horse-idle");
  }
}

export default HorseRide;

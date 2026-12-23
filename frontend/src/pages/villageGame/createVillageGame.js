import Phaser from "phaser";
import PlaceScene from "./PlaceScene";

// 2-ზე მეტი სიმკვრივე თვალისთვის თითქმის შეუმჩნეველია, ბატარეას კი ხარჯავს.
const MAX_PIXEL_RATIO = 2;

// 120 Hz ეკრანზეც წამში დაახლოებით 60 კადრი დაიხატოს — ესეც ბატარეისთვის.
// ზუსტად 60 არ ვარგა: ეკრანის სიხშირე ოდნავ მერყეობს და 60 Hz-ზე კადრები იკარგებოდა.
const FPS_LIMIT = 62;

// ელემენტის ზომის ცვლილებას ResizeObserver ზუსტად გვატყობინებს. iOS 12-ის Safari-ს ის არ
// აქვს და იქ ფანჯრის ზომას ვუსმენთ. მთელ ეკრანზე გაშლისას ფანჯარა არ იცვლება, ამიტომ
// React მაშინ fitSize-ს თვითონ იძახებს.
const watchSize = (element, onChange) => {
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(onChange);
    observer.observe(element);
    return () => observer.disconnect();
  }
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
};

/**
 * createVillageGame
 * უშვებს Phaser-ს parent ელემენტში. React-ის მხარემ Phaser-ის შიდა
 * ობიექტები არ იცის და მხოლოდ დაბრუნებული ფუნქციებით სარგებლობს.
 *
 * @param {HTMLElement} parent - ელემენტი, რომელსაც CSS-ით აქვს ზომა მიცემული
 * @param {object} region - არჩეული მხარე: REGIONS-ის ერთ-ერთი ელემენტი
 * @param {object} callbacks
 * @param {() => void} callbacks.onReady
 * @param {(id: string) => void} callbacks.onRead - პერსონაჟი მივიდა ქვასთან და სიტყვა წაიკითხა
 * @param {(id: string | null) => void} callbacks.onNear - რომელ საგანთან ან კართან დგას პერსონაჟი;
 *   null, თუ არცერთთან
 * @param {(job: string) => void} callbacks.onFinish - საქმე დასრულდა, მაგალითად herding, ცხვრების შერეკვა
 * @param {(isRidden: boolean) => void} callbacks.onRide - პერსონაჟი ცხენზე შეჯდა ან ჩამოვიდა
 * @param {() => void} callbacks.onError
 */
export const createVillageGame = (parent, region, callbacks) => {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const measure = () => ({
    width: Math.round(parent.clientWidth * pixelRatio),
    height: Math.round(parent.clientHeight * pixelRatio),
  });

  const scenes = region.places.map((place) => new PlaceScene(place, region, pixelRatio, callbacks));
  let [active] = scenes;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    backgroundColor: "#95c673",
    banner: false,
    scale: { parent, mode: Phaser.Scale.NONE, zoom: 1 / pixelRatio, ...measure() },
    fps: { limit: FPS_LIMIT },
    physics: { default: "arcade" },
    // თაგვი და შეხება თამაშს არ სჭირდება: ღილაკები React-ისაა, გვერდი კი
    // canvas-ზე თითის გასმითაც უნდა გადაადგილდეს.
    input: { mouse: false, touch: false },
    // ხმებს React უკრავს.
    audio: { noAudio: true },
    // თავიდან მხოლოდ პირველი ეშვება.
    scene: scenes,
  });

  const fitSize = () => {
    const { width, height } = measure();
    if (!game.isBooted || !width || !height) return;
    if (width !== game.scale.width || height !== game.scale.height) game.scale.resize(width, height);
  };
  const stopWatchingSize = watchSize(parent, fitSize);

  return {
    fitSize,
    setStick: (direction) => active.setStick(direction),
    setHelperStick: (direction) => active.setHelperStick(direction),
    setHelper: (id) => active.setHelper(id),
    callHelper: () => active.callHelper(),
    searchStone: (itemId) => active.searchStone(itemId),
    markFound: (id) => active.markFound(id),
    survey: () => active.survey(),
    pause: () => active.pause(),
    resume: () => active.scene.resume(),
    act: (id) => active.act(id),
    dismount: () => active.dismount(),
    // სანამ ერთ ადგილას ვართ, მეორე „სძინავს“ და იქ ყველაფერი ისე რჩება, როგორც დავტოვეთ.
    enter: (placeId) => {
      active.leave();
      active.scene.switch(placeId);
      active = scenes.find(({ place }) => place.id === placeId);
    },
    destroy: () => {
      stopWatchingSize();
      game.destroy(true);
    },
  };
};

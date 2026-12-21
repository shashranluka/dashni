import Phaser from "phaser";
import PlaceScene from "./PlaceScene";
import { PLACES, START_PLACE } from "./places";

// 2-ზე მეტი სიმკვრივე თვალისთვის თითქმის შეუმჩნეველია, ბატარეას კი ხარჯავს.
const MAX_PIXEL_RATIO = 2;

// 120 Hz ეკრანზეც წამში დაახლოებით 60 კადრი დაიხატოს — ესეც ბატარეისთვის.
// ზუსტად 60 არ ვარგა: ეკრანის სიხშირე ოდნავ მერყეობს და 60 Hz-ზე კადრები იკარგებოდა.
const FPS_LIMIT = 62;

/**
 * createVillageGame
 * უშვებს Phaser-ს parent ელემენტში. React-ის მხარემ Phaser-ის შიდა
 * ობიექტები არ იცის და მხოლოდ დაბრუნებული ფუნქციებით სარგებლობს.
 *
 * @param {HTMLElement} parent - ელემენტი, რომელსაც CSS-ით აქვს ზომა მიცემული
 * @param {object} callbacks
 * @param {() => void} callbacks.onReady
 * @param {(heroId: string, x: number, y: number) => void} callbacks.onMove - ყოველ კადრზე, თითო პერსონაჟის ადგილი
 * @param {(stones: { id: string, x: number, y: number }[]) => void} callbacks.onScatter - სად დაიდო რომელი საგნის ქვა
 * @param {(id: string) => void} callbacks.onRead - რომელიმე პერსონაჟი მივიდა ქვასთან და სიტყვა წაიკითხა
 * @param {(heroId: string, id: string | null) => void} callbacks.onNear - რომელ საგანთან ან კართან დგას პერსონაჟი;
 *   null, თუ არცერთთან
 * @param {(id: string, spot: { x: number, y: number } | null) => void} callbacks.onItemMove - ცხოველი
 *   სხვა ადგილას გადავიდა; null, თუ ახლა პერსონაჟებთან ერთადაა
 * @param {(heroIds: string[]) => void} callbacks.onRide - ვინ ზის ცხენზე
 * @param {(isLooking: boolean) => void} callbacks.onLook - კოშკიდან ზემოდან ყურება დაიწყო ან დასრულდა
 * @param {() => void} callbacks.onError
 */
export const createVillageGame = (parent, callbacks) => {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const measure = () => ({
    width: Math.round(parent.clientWidth * pixelRatio),
    height: Math.round(parent.clientHeight * pixelRatio),
  });

  const scenes = Object.values(PLACES).map((place) => new PlaceScene(place, pixelRatio, callbacks));
  const sceneOf = (placeId) => scenes.find(({ place }) => place.id === placeId);

  // სანამ ერთ ადგილას ვართ, მეორე „სძინავს“ და იქ ყველაფერი ისე რჩება, როგორც დავტოვეთ.
  let active = sceneOf(START_PLACE);
  const show = (placeId) => {
    active.scene.switch(placeId);
    active = sceneOf(placeId);
  };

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

  const resizeObserver = new ResizeObserver(() => {
    const { width, height } = measure();
    if (!game.isBooted || !width || !height) return;
    if (width !== game.scale.width || height !== game.scale.height) game.scale.resize(width, height);
  });
  resizeObserver.observe(parent);

  return {
    setStick: (heroId, direction) => active.setStick(heroId, direction),
    markFound: (id, heroId) => active.markFound(id, heroId),
    pause: () => active.pause(),
    resume: () => active.scene.resume(),
    act: (heroId, id) => active.act(heroId, id),
    dismount: (heroId) => active.dismount(heroId),
    enter: (placeId) => {
      active.leave();
      show(placeId);
    },
    // თამაში მხოლოდ მაშინ მთავრდება, როცა ყველა ადგილი ნანახია, ამიტომ reset ყველას შეუძლია.
    startOver: () => {
      scenes.forEach((scene) => scene.reset());
      // დაპაუზებულ ადგილს Phaser ვერ „აძინებს“, ამიტომ ჯერ ვაგრძელებთ და მერე ვტოვებთ.
      active.scene.resume();
      if (active.place.id !== START_PLACE) show(START_PLACE);
    },
    destroy: () => {
      resizeObserver.disconnect();
      game.destroy(true);
    },
  };
};

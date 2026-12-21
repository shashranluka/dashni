import Phaser from "phaser";
import VillageScene from "./VillageScene";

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
 * @param {{ onReady: () => void, onMeet: (id: string) => void, onError: () => void }} callbacks
 */
export const createVillageGame = (parent, callbacks) => {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const measure = () => ({
    width: Math.round(parent.clientWidth * pixelRatio),
    height: Math.round(parent.clientHeight * pixelRatio),
  });

  const scene = new VillageScene({
    ...callbacks,
    onReady: () => {
      // canvas ეკრანის ნამდვილ პიქსელებშია, რუკა კი CSS პიქსელებში.
      scene.cameras.main.setZoom(pixelRatio);
      callbacks.onReady();
    },
  });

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
    scene,
  });

  const resizeObserver = new ResizeObserver(() => {
    const { width, height } = measure();
    if (!game.isBooted || !width || !height) return;
    if (width !== game.scale.width || height !== game.scale.height) game.scale.resize(width, height);
  });
  resizeObserver.observe(parent);

  return {
    setDirection: (direction, pressed) => scene.setDirection(direction, pressed),
    markFound: (id) => scene.markFound(id),
    resume: () => scene.scene.resume(),
    startOver: () => scene.startOver(),
    destroy: () => {
      resizeObserver.disconnect();
      game.destroy(true);
    },
  };
};

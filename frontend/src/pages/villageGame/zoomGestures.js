// გორგოლაჭის ერთი ნაბიჯი დაახლოებით 100 ერთეულია და კამერას 15%-ით სწევს.
const WHEEL_SPEED = 0.0015;
// თაჩპედზე ორი თითის გაშლას ბრაუზერი ctrl-იან გორგოლაჭად გვაწვდის, ოღონდ მცირე რიცხვებით.
const TRACKPAD_SPEED = 0.01;

const spread = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/**
 * watchZoom
 * კამერის მართვა გორგოლაჭით და ორი თითით. ერთი თითი ისევ გვერდს ამოძრავებს.
 *
 * @param {HTMLElement} element
 * @param {(factor: number) => void} onZoom - რამდენჯერ უნდა მოახლოვდეს; 1-ზე ნაკლები აშორებს
 * @returns {() => void} მოსმენის შეწყვეტა
 */
export const watchZoom = (element, onZoom) => {
  let lastSpread = null;

  const handleWheel = (e) => {
    e.preventDefault();
    onZoom(Math.exp(-e.deltaY * (e.ctrlKey ? TRACKPAD_SPEED : WHEEL_SPEED)));
  };

  // targetTouches-ში ჯოისტიკზე დადებული თითი არ ხვდება: სიარულისას კამერა არ იძვრის.
  const handleTouch = (e) => {
    if (e.targetTouches.length !== 2) {
      lastSpread = null;
      return;
    }
    // თორემ ბრაუზერი მთელ გვერდს გაადიდებდა.
    if (e.cancelable) e.preventDefault();
    const nextSpread = spread(e.targetTouches);
    if (lastSpread && nextSpread) onZoom(nextSpread / lastSpread);
    lastSpread = nextSpread;
  };

  const listeners = [
    ["wheel", handleWheel],
    ...["touchstart", "touchmove", "touchend", "touchcancel"].map((type) => [type, handleTouch]),
  ];
  listeners.forEach(([type, listener]) => element.addEventListener(type, listener, { passive: false }));
  return () => listeners.forEach(([type, listener]) => element.removeEventListener(type, listener));
};

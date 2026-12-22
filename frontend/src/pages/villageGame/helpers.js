// დამხმარე ცხოველები. სახელის წაწერის შემდეგ მოთამაშე ერთ-ერთს ირჩევს და პერსონაჟთან
// ერთად მართავს. id მათი საგნისა და ნახატისაც არის.
//
// speed: მართვისას; pace: სიჩქარე, რომელზეც სირბილის კადრები ფეხების ნაბიჯს ერგება;
// side: რა მანძილზე დგას პერსონაჟის გვერდით.
const CONTROLS = {
  side: "left",
  keys: { up: "W", left: "A", down: "S", right: "D" },
  keyLabels: ["W", "A", "S", "D"],
  action: { code: "Space", label: "Space" },
};

export const HELPERS = [
  { id: "horse", name: "ცხენი", speed: 340, pace: 400, sideDistance: 76, ...CONTROLS },
  { id: "dog", name: "ძაღლი", speed: 300, pace: 230, sideDistance: 52, ...CONTROLS },
];

/** კლავიში, რომელიც დამხმარეს ცვლის, როცა ორივეს აწერია სახელი. */
export const SWITCH_KEY = { code: "KeyQ", label: "Q" };

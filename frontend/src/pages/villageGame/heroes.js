// ორი პერსონაჟი, რომლებსაც ერთი მოთამაშე ერთდროულად მართავს: მარცხენა ხელით
// გოგოს, მარჯვენათი ბიჭს. id მათი ნახატის სახელიცაა.
export const HEROES = [
  {
    id: "girl",
    name: "გოგო",
    color: "#d8263c",
    side: "left",
    keys: { up: "W", left: "A", down: "S", right: "D" },
    keyLabels: ["W", "A", "S", "D"],
    // code: KeyboardEvent.code, ანუ კლავიშის ადგილი და არა ასო.
    action: { code: "Space", label: "Space" },
    // ნახატის სიმაღლე კაბის ან ჩოხის ბოლომდე: ცხენზე ფეხები აღარ ჩანს.
    coatHeight: 72,
  },
  {
    id: "boy",
    name: "ბიჭი",
    color: "#2466c9",
    side: "right",
    keys: { up: "UP", left: "LEFT", down: "DOWN", right: "RIGHT" },
    keyLabels: ["↑", "←", "↓", "→"],
    action: { code: "Enter", label: "Enter" },
    coatHeight: 67,
  },
];

const SPACING = 28;

/** სად დგას პერსონაჟი, როცა ორივე ერთ ადგილას ჩნდება: გვერდიგვერდ. */
export const besides = ({ x, y }, { side }) => ({ x: x + (side === "left" ? -SPACING : SPACING), y });

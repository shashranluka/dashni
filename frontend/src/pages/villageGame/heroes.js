import { HELPERS } from "./helpers";

// როგორ იმართება პერსონაჟი. დამხმარის მართვა helpers.js-შია. side: ეკრანის რომელ მხარესაა მისი ღილაკი და ჯოისტიკი.
const CONTROLS = {
  side: "right",
  keys: { up: "UP", left: "LEFT", down: "DOWN", right: "RIGHT" },
  keyLabels: ["↑", "←", "↓", "→"],
  // code: KeyboardEvent.code, ანუ კლავიშის ადგილი და არა ასო.
  action: { code: "Enter", label: "Enter" },
};

// id მათი ნახატის სახელიცაა. coatHeight: სიმაღლე კაბის ან ჩოხის ბოლომდე, ჩვეულებრივი ზომის ნახატში: ცხენზე
// მჯდომს მხოლოდ ეს ნაწილი უჩანს, ფეხები კი ცალკე ეხატება.
export const GIRL = { id: "girl", name: "გოგო", color: "#d8263c", coatHeight: 72, ...CONTROLS };
export const BOY = { id: "boy", name: "ბიჭი", color: "#2466c9", coatHeight: 67, ...CONTROLS };

// გოგო, როცა ბიჭთან ერთად ხიდს აკეთებს: მოთამაშე არ ატარებს და მხოლოდ მოქმედების ღილაკი აქვს,
// დამხმარისა.
const [{ side, action }] = HELPERS;
export const PARTNER = { ...GIRL, side, action };

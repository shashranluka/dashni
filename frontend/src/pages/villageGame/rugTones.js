// ერთი ზოლისა და კოჭის ზომა ნახატში.
export const BAND = { width: 84, height: 21 };
// plate: ფირფიტის სიმაღლე, რომელზეც ფერის სახელი წერია.
export const SPOOL = { width: 80, height: 52, plate: 22 };

// word: ფერის თუშური სახელი, რომელიც კოჭს აწერია, translation: ქართული, fill: ძაფის ფერი, mark: მასზე გავლებული ხაზებისა.
// ჭრელ ძაფს ერთი ფერი არ აქვს: მას MotleyYarn-ის ნახატი ავსებს (RugParts.jsx).
export const MOTLEY_ID = "village-motley-yarn";
export const TONES = {
  red: { word: "წეგეჼ", translation: "წითელი", fill: "#b3322f", mark: "#f0b9a0" },
  yellow: { word: "კაპრაშ", translation: "ყვითელი", fill: "#e0a92e", mark: "#8f6410" },
  green: { word: "აფეჼ", translation: "მწვანე", fill: "#4f7d44", mark: "#cfe0b8" },
  blue: { word: "სეჲნი̆", translation: "ლურჯი", fill: "#3f86c9", mark: "#d3e6f7" },
  black: { word: "ჺარჭიჼ", translation: "შავი", fill: "#29262b", mark: "#a49eac" },
  white: { word: "კუიჼ", translation: "თეთრი", fill: "#f1e8d5", mark: "#a08c66" },
  motley: { word: "ყარწეჼ", translation: "ჭრელი", fill: `url(#${MOTLEY_ID})`, mark: "#fff" },
  ash: { word: "აპყარბასიჼ", translation: "ნაცრისფერი", fill: "#b7b5b1", mark: "#6d6a66" },
  dun: { word: "ლეგ", translation: "ლეგა", fill: "#7b6a5b", mark: "#d8ccbf" },
};

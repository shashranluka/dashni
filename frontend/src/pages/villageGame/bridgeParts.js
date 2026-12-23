// ხიდის აღსადგენად საჭირო საგნები. ბარშიც და მთაშიც ერთი და იგივე საქმეა: BridgeWork.js.
export const AXE = {
  id: "axe",
  word: "დიკ",
  translation: "ცული",
  reward: "აიღე და ნიშნიანი ხე მოჭერი: მისი მორებით ხიდი აღდგება.",
  action: "აიღე ცული",
  isHidden: true,
  body: { width: 34, height: 10 },
};

// brokenImage: როგორ გამოიყურება, სანამ არ აღდგება. isFlat: მიწაზე დევს და ზედ დადიან.
export const BROKEN_BRIDGE = {
  id: "bridge",
  word: "ტივ",
  translation: "ხიდი",
  reward: "ხიდი ჩატეხილია და ორი მორი სჭირდება. იპოვე ცული, მოჭერი ნიშნიანი ხე და მორები ცხენს მოათრევინე.",
  action: "დადე მორი",
  brokenImage: "brokenbridge",
  isFlat: true,
  body: { width: 200, height: 90 },
};

/**
 * ნიშნიანი ხე და ორი მორი, რომლებიც მოჭრის შემდეგ მის გვერდით რჩება.
 *
 * @param {{ x: number, y: number }} spot - სად დგას ხე
 * @param {{ tree: string, stump: string, log: string }} images
 */
export const createTimber = ({ x, y }, { tree, stump, log }) => {
  const part = { image: log, action: "მიაბი მორი", requires: "felling", body: { width: 104, height: 20 } };
  return [
    { id: "timber", image: tree, extraImages: [stump], action: "მოჭერი ხე", x, y, body: { width: 26, height: 14 } },
    { id: "log1", ...part, x: x + 90, y: y - 12 },
    { id: "log2", ...part, x: x + 105, y: y + 28 },
  ];
};

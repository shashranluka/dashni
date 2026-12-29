// ხიდი. მთაში უბრალოა და თავიდანვე გაივლება, ბარში კი ჩატეხილია და ბიჭი გოგოსთან ერთად აკეთებს
// (TeamBridge.js). isFlat: მიწაზე დევს და ზედ დადიან.
export const BRIDGE = {
  id: "bridge",
  word: "ტივ",
  translation: "ხიდი",
  isFlat: true,
  body: { width: 200, height: 90 },
};

// ბარის დიდი ხიდი: შუაში ბურჯი დგას და თითო მორი ნაპირიდან მხოლოდ იქამდე წვდება. ჯერ გოგოს მხარე კეთდება.
//
// brokenImage: როგორ გამოიყურება, სანამ არ აღდგება; mendedImage: როგორ მერე. laid: სად წვება
// მორები, plankSpots: სად იგება ფიცრების შეკვრები, ხიდის წერტილიდან; signRise: რა სიმაღლეზეა ნიშანი.
export const LONG_BRIDGE = {
  brokenImage: "brokenlong",
  mendedImage: "longbridge",
  isFlat: true,
  body: { width: 300, height: 150 },
  laid: [{ x: -88, y: -136 }, { x: -88, y: -58 }, { x: 88, y: -136 }, { x: 88, y: -58 }],
  plankSpots: [80, 0, -80],
  signRise: 216,
};

/** ხე, რომელიც ცულით იჭრება. falls: საით ეცემა, 1 მარჯვნივ, -1 მარცხნივ. */
export const createTree = (tree) => ({
  ...tree,
  image: "tree",
  extraImages: ["sprucestump"],
  isWood: true,
  action: "მოჭერი ხე",
  body: { width: 26, height: 14 },
});

/**
 * ხიდისთვის ნიშნიანი ხე და ორი მორი, რომლებიც მოჭრის შემდეგ მის გვერდით რჩება.
 *
 * @param {{ x: number, y: number, falls?: number }} spot - სად დგას ხე და საით ეცემა
 * @param {{ timber: string, logs: string[] }} ids
 * @param {{ image: string, length: number, rows: number[] }} log - rows: მორები ხის წერტილიდან რა
 *   სიმაღლეზეა
 */
export const createTimber = ({ x, y, falls = 1 }, { timber, logs }, { image, length, rows }) => {
  // ჯირკვს მორი არ უნდა ეხებოდეს.
  const start = 38 + length / 2;
  const part = {
    image,
    action: "მიაბი მორი",
    requires: timber,
    isTowed: true,
    body: { width: length, height: 20 },
  };
  return [
    createTree({ id: timber, falls, x, y }),
    { id: logs[0], ...part, x: x + falls * start, y: y + rows[0] },
    { id: logs[1], ...part, x: x + falls * (start + 15), y: y + rows[1] },
  ];
};

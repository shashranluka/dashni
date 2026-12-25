import { BASELINE } from "./sceneArt";

// მოძრავი ნახატები. თითოეულის SVG კადრების ბადეა: 0 კადრი უძრავად მდგომია
// (ის ჩანს რუკაზეც), დანარჩენი მოძრაობისაა.

// ორივე პერსონაჟის ბადის მწკრივები: წინიდან, ზურგიდან, გვერდიდან და ორი დიაგონალი —
// წინ და უკან. ბოლო სამი მარჯვნივ იყურება, მარცხნივ სიარულისას კი სარკისებურად ბრუნდება.
// მეექვსე მწკრივში ცხენზე მჯდომის ფეხებია, თითო კადრი თითო ხედისთვის.
const HERO_COLUMNS = 11;
export const HERO_VIEWS = ["down", "up", "side", "side-down", "side-up"];

// ცხენისა და ძაღლის ბადეში ხუთი თანაბარი ნაწილია: გვერდიდან, დიაგონალზე წინ და უკან,
// პირდაპირ წინიდან და ზურგიდან. სახელი მოძრაობის დაბოლოებაა: "run-side-up".
const TURNS = ["", "-side-down", "-side-up", "-down", "-up"];

// ხედები ყოველ 45 გრადუსში იცვლება. ახლანდელ ხედს ცოტა მეტხანს ვინარჩუნებთ, რომ ზღვართან
// ნახატი წინ და უკან არ ხტებოდეს.
const TURN_ANGLE = 45;
const KEEP_ANGLE = 30;

const tiltOf = (turn) => (turn === "" ? 0 : turn.startsWith("-side") ? 1 : 2);

/**
 * საით უნდა იყურებოდეს ცხენი ან ძაღლი (dx, dy) მიმართულებით.
 *
 * @returns {string} ერთ-ერთი TURNS-იდან
 */
export const turnTo = (dx, dy, turn) => {
  const angle = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
  const current = tiltOf(turn);
  const tilt = Math.abs(angle - current * TURN_ANGLE) < KEEP_ANGLE ? current : Math.round(angle / TURN_ANGLE);
  if (tilt === 0) return "";
  return `${tilt === 1 ? "-side" : ""}${dy < 0 ? "-up" : "-down"}`;
};

const riderView = (turn) => HERO_VIEWS.indexOf(turn.slice(1) || "side");

/** პერსონაჟის კადრი, როცა ცხენზე ზის, და მისი ფეხები, რომლებიც ცხენის წინ იხატება. */
export const riderFrame = (turn) => riderView(turn) * HERO_COLUMNS;
export const riderLegsFrame = (turn) => HERO_VIEWS.length * HERO_COLUMNS + riderView(turn);
// ამდენი წერტილით მაღლაა ფეხები თავის კადრში დახატული, თორემ ჩექმები არ ჩაეტეოდა.
const LEGS_RAISED = 24;
/** ფეხების კადრის ის წერტილი, რომელიც მდგომი პერსონაჟის ფეხებს ემთხვევა: სიმაღლის ნაწილი. */
export const LEGS_BASELINE = BASELINE - LEGS_RAISED / 88;

// ერთი და იგივე მოძრაობა ხუთივე ხედისთვის. count — რამდენი კადრია თითო ხედში.
const inEveryTurn = (count, moves) =>
  Object.fromEntries(
    TURNS.flatMap((turn, part) =>
      Object.entries(moves).map(([move, frames]) => [
        `${move}${turn}`,
        frames.map(([frame, ms]) => [part * count + frame, ms]),
      ]),
    ),
  );

// [კადრი, რამდენ მილიწამს ჩანს]
const heroMoves = Object.fromEntries(
  HERO_VIEWS.flatMap((view, row) => {
    const first = row * HERO_COLUMNS;
    return [
      // სუნთქავს და ხანდახან თვალს ახამხამებს
      [`idle-${view}`, [[0, 1300], [1, 650], [0, 900], [1, 650], [0, 500], [2, 120]].map(([frame, ms]) => [first + frame, ms])],
      [`walk-${view}`, [3, 4, 5, 6, 7, 8, 9, 10].map((frame) => [first + frame, 55])],
    ];
  }),
);

// size: რამდენჯერ დიდია პერსონაჟის ნახატი. ხელების, ზურგისა და უნაგირის წერტილები 1-ისთვისაა.
const createHero = (size) => ({ size, width: 64 * size, height: 88 * size, moves: heroMoves });

export const SHEETS = {
  girl: createHero(1),
  boy: createHero(1.25),
  horse: {
    width: 170,
    height: 128,
    moves: inEveryTurn(14, {
      // კუდს იქნევს, მერე თავს აქნევს
      idle: [[0, 1100], [1, 150], [2, 220], [1, 150], [0, 90], [5, 90], [4, 150], [5, 120], [0, 900], [1, 160], [3, 420], [1, 160]],
      run: [6, 7, 8, 9, 10, 11, 12, 13].map((frame) => [frame, 62]),
    }),
  },
  dog: {
    width: 112,
    height: 84,
    moves: inEveryTurn(12, {
      idle: [[0, 90], [1, 110], [2, 90], [3, 110]],
      run: [4, 5, 6, 7, 8, 9, 10, 11].map((frame) => [frame, 55]),
    }),
  },
  bird: {
    width: 100,
    height: 112,
    moves: {
      // იხედება, კენკავს და ადგილზე ფრთხიალებს
      idle: [
        [0, 800], [1, 120], [0, 350], [2, 110], [0, 600], [3, 700], [0, 450],
        [4, 80], [5, 130], [4, 90], [5, 130], [4, 80], [0, 900],
        [6, 90], [7, 90], [8, 90], [9, 90], [6, 80], [0, 500],
      ],
    },
  },
  bear: {
    width: 103,
    height: 65,
    moves: {
      // სუნთქავს, მიწას ყნოსავს და თავს მაღლა სწევს
      idle: [
        [0, 450], [1, 300], [2, 550], [1, 300], [0, 400], [3, 130], [0, 500], [4, 170], [5, 350], [6, 200], [5, 220],
        [6, 200], [5, 300], [4, 170], [0, 600], [1, 300], [7, 1000], [1, 300],
      ],
    },
  },
  sheep: {
    width: 92,
    height: 72,
    moves: {
      // ძოვს და ხანდახან თავს სწევს
      idle: [[0, 1400], [1, 130], [2, 130], [3, 900], [4, 220], [3, 700], [4, 220], [3, 500], [2, 130], [1, 130]],
      walk: [5, 6, 7, 8, 9, 10, 11, 12].map((frame) => [frame, 40]),
    },
  },
  goat: {
    width: 116,
    height: 104,
    moves: {
      // იცოხნება, კუდს იქნევს და ბალახს წვდება
      idle: [
        [0, 170], [1, 170], [0, 170], [1, 170], [0, 170], [1, 170], [2, 110], [3, 110], [2, 110], [3, 110],
        [0, 500], [4, 130], [0, 400], [5, 130], [6, 200], [7, 200], [6, 200], [7, 200], [5, 130],
      ],
    },
  },
  cow: {
    width: 192,
    height: 116,
    moves: {
      // იცოხნება, კუდს იქნევს და ძოვს
      idle: [
        [0, 190], [1, 190], [0, 190], [1, 190], [2, 130], [3, 130], [2, 130], [3, 130], [0, 500], [4, 140], [0, 400],
        [5, 180], [6, 260], [7, 220], [6, 220], [7, 220], [6, 260], [5, 180],
      ],
      walk: [8, 9, 10, 11, 12, 13, 14, 15].map((frame) => [frame, 55]),
    },
  },
  wolf: {
    width: 130,
    height: 100,
    moves: {
      // სუნთქავს, ყურს აპარტყუნებს და ყმუის
      idle: [
        [0, 500], [1, 300], [2, 450], [1, 300], [0, 400], [3, 120], [0, 500], [4, 160], [0, 600],
        [5, 170], [6, 260], [7, 550], [6, 260], [7, 550], [5, 180], [0, 600], [1, 300], [2, 400],
      ],
    },
  },
};

export const framesOf = (name) => `${name}-frames`;

/** ჩატვირთული ბადეების კადრებსა და მოძრაობებს ერთხელ ქმნის: ისინი ყველა ადგილისთვის საერთოა. */
export const createMoves = ({ textures, anims }, artScale) => {
  Object.entries(SHEETS).forEach(([name, { width, height, moves }]) => {
    const key = framesOf(name);
    if (!textures.exists(name) || textures.exists(key)) return;

    textures.addSpriteSheet(key, textures.get(name).getSourceImage(), {
      frameWidth: width * artScale,
      frameHeight: height * artScale,
    });
    Object.entries(moves).forEach(([move, frames]) => {
      anims.create({
        key: `${name}-${move}`,
        frames: frames.map(([frame, duration]) => ({ key, frame, duration })),
        repeat: -1,
      });
    });
  });
};

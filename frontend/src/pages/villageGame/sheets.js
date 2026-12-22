// მოძრავი ნახატები. თითოეულის SVG კადრების ბადეა: 0 კადრი უძრავად მდგომია
// (ის ჩანს რუკაზეც), დანარჩენი მოძრაობისაა.

// ორივე პერსონაჟის ბადის მწკრივები: წინიდან, ზურგიდან, გვერდიდან და ორი დიაგონალი —
// წინ და უკან. ბოლო სამი მარჯვნივ იყურება, მარცხნივ სიარულისას კი სარკისებურად ბრუნდება.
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

/** პერსონაჟის კადრი, როცა ცხენზე ზის. */
export const riderFrame = (turn) => HERO_VIEWS.indexOf(turn.slice(1) || "side") * HERO_COLUMNS;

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

export const SHEETS = {
  girl: { width: 64, height: 88, moves: heroMoves },
  boy: { width: 64, height: 88, moves: heroMoves },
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
    width: 124,
    height: 130,
    moves: {
      // სუნთქავს და ხელს გვიქნევს
      idle: [
        [0, 450], [1, 300], [2, 550], [1, 300], [0, 450], [1, 300], [3, 130], [2, 450], [1, 300], [0, 350],
        [4, 200], [5, 170], [6, 170], [5, 170], [7, 170], [5, 170], [6, 170], [5, 170], [7, 170], [4, 200],
      ],
    },
  },
  sheep: {
    width: 144,
    height: 96,
    moves: {
      // რიგრიგობით ძოვენ
      idle: [
        [0, 900], [1, 130], [2, 130], [3, 900], [2, 200], [3, 700],
        [4, 150], [5, 150], [6, 900], [7, 1000], [8, 150], [9, 150],
      ],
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

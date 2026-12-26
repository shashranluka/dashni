import { useEffect, useRef, useState } from "react";
import ColorChoice from "./ColorChoice";
import { Band, MotleyYarn, Spool, SpoolPlate } from "./RugParts";
import { addPlace, advance, COLUMNS, findNeeded, findPull, hangRug, isSettled, isStuck, isUnravelled, MAX_PLACES, SPOOL_SIZE, takeSpool } from "./rugRules";
import { BAND, SPOOL, TONES } from "./rugTones";

// ამდენ ხანში იხვევა ერთი ზოლის ძაფი. VillageGame.scss-ის village-game-pull და -thread ამავე დროს გრძელდება.
const STEP_TIME = 260;

// ნახატი: ზემოთ ფარდაგი, ქვემოთ, ყოველი სვეტის გასწვრივ, კოჭის ადგილი. დამატებული ადგილები მეორე რიგშია
// და ნახატს row-ით ამაღლებს.
const VIEW = { width: 460, height: 392, row: 60 };
const RUG = { x: 20, y: 18 };
const FRAME = { y: 312, height: 74 };
// რიგში მხოლოდ პირველი კოჭი აიღება, მის უკან მდგომებიდან კი ამდენი ჩანს.
const SEEN_BEHIND = 2;

const MESSAGES = {
  start: "ფარდაგი ქვედა კიდიდან ირღვევა. კოჭს ფერის თუშური სახელი აწერია: აირჩიე ის, რომლის ფერიც კიდეზე ჩანს.",
  playing: "სავსე კოჭი მიდის და ადგილს ათავისუფლებს. ყველა ადგილი უხმარი კოჭებით არ გაავსო!",
  choosing: "ამ ფერის კოჭი ახალ ადგილზე დადგება.",
  full: "ადგილი აღარ არის. დაამატე ახალი ან იგივე ფარდაგი თავიდან სცადე.",
  stuck: "ადგილი აღარ არის და ძაფი არცერთ კოჭს არ ერგება. იგივე ფარდაგი თავიდან სცადე.",
  done: "ყველა ძაფი დახვეულია. ამ ძაფით ახალი ფარდაგი მოიქსოვება.",
};

const middleOf = (column) => RUG.x + (column + 0.5) * BAND.width;
const spotOf = (place) => ({ x: middleOf(place % COLUMNS), y: FRAME.y + Math.floor(place / COLUMNS) * VIEW.row });

function Thread({ pull: { place, column }, rug }) {
  const from = { x: middleOf(column), y: RUG.y + rug[column].length * BAND.height };
  const to = { x: spotOf(place).x, y: spotOf(place).y + 34 };
  const color = rug[column][rug[column].length - 1];
  const line = `M${from.x} ${from.y}C${from.x} ${from.y + 40} ${to.x} ${to.y - 50} ${to.x} ${to.y}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={line} stroke="#3b2a1e" strokeWidth="6" />
      <path className="village-game__thread" d={line} stroke={TONES[color].fill} strokeWidth="3.5" />
    </g>
  );
}

function Loom({ rug, places }) {
  const pull = findPull({ rug, places });
  const extraHeight = places.length > COLUMNS ? VIEW.row : 0;
  const height = VIEW.height + extraHeight;
  return (
    <svg className="village-game__loom" viewBox={`0 0 ${VIEW.width} ${height}`} aria-hidden="true">
      <MotleyYarn />
      <rect width={VIEW.width} height={height} fill="#d9c29a" />
      <path d="M8 10H452" stroke="#3b2a1e" strokeWidth="13" strokeLinecap="round" />
      <path d="M8 10H452" stroke="#a87545" strokeWidth="8" strokeLinecap="round" />
      {rug.map((bands, column) =>
        bands.map((color, row) => (
          <g key={`${column}-${row}`} transform={`translate(${RUG.x + column * BAND.width} ${RUG.y + row * BAND.height})`}>
            <Band
              color={color}
              isLoose={row === bands.length - 1}
              isPulled={row === bands.length - 1 && column === pull?.column}
            />
          </g>
        )),
      )}

      <rect
        x="10"
        y={FRAME.y}
        width={VIEW.width - 20}
        height={FRAME.height + extraHeight}
        rx="14"
        fill="#dfe8cf"
        stroke="#5f8f4a"
        strokeWidth="4"
      />
      {/* ძაფი კოჭის ფირფიტის უკან მიდის, რომ წარწერა არ დაფაროს. */}
      {pull && <Thread pull={pull} rug={rug} />}
      {places.map((spool, place) => (
        <g key={place} transform={`translate(${spotOf(place).x - SPOOL.width / 2} ${spotOf(place).y + 11})`}>
          {spool ? <Spool {...spool} /> : <circle cx="40" cy="26" r="9" fill="none" stroke="#5f8f4a" strokeWidth="3" strokeDasharray="5 4" />}
        </g>
      ))}
    </svg>
  );
}

/** დარღვეული ფარდაგის ყველა ფერი სავსე კოჭებზე, თავისი სახელით. */
function Yarn({ rug }) {
  const colors = [...new Set(rug.flat())];
  const cell = { width: SPOOL.width + 8, height: SPOOL.height + 10 };
  const inRow = 5;
  return (
    <svg className="village-game__yarn" viewBox={`0 0 ${inRow * cell.width} ${Math.ceil(colors.length / inRow) * cell.height}`}>
      <MotleyYarn />
      {colors.map((color, index) => (
        <g key={color} transform={`translate(${(index % inRow) * cell.width + 4} ${Math.floor(index / inRow) * cell.height + 5})`}>
          <Spool color={color} wound={SPOOL_SIZE} />
        </g>
      ))}
    </svg>
  );
}

function Piles({ piles, isBlocked, onTake }) {
  return (
    <ul className="village-game__piles" aria-label="კოჭები">
      {piles.map(([first, ...behind], pile) => (
        <li key={pile}>
          {first && (
            <button type="button" aria-disabled={isBlocked} onClick={(e) => onTake(e, pile)}>
              <svg viewBox={`0 0 ${SPOOL.width} ${SPOOL.height}`}>
                <Spool color={first.color} wound={0} />
              </svg>
            </button>
          )}
          {behind.slice(0, SEEN_BEHIND).map(({ id, color }) => (
            <svg key={id} viewBox={`0 0 ${SPOOL.width} ${SPOOL.plate}`} aria-hidden="true">
              <SpoolPlate color={color} />
            </svg>
          ))}
        </li>
      ))}
    </ul>
  );
}

/**
 * RugDialog
 * ძველი ფარდაგის დარღვევა: მოთამაშე კოჭებს ირჩევს, ისინი კი ქვედა კიდიდან თავისი ფერის ძაფს
 * ახვევენ. თუ ყველა ადგილი ისეთმა კოჭებმა დაიკავა, რომლებსაც ძაფი არ ერგება, თავიდან იწყებს ან
 * ადგილს ამატებს: ამისთვის საჭირო ფერი თუშური სიტყვით უნდა აირჩიოს.
 *
 * @param {(name: "success" | "error") => void} onSound
 * @param {() => void} onDone - ფარდაგი ბოლომდე დაირღვა
 * @param {() => void} onClose
 */
function RugDialog({ onSound, onDone, onClose }) {
  const [start] = useState(hangRug);
  const [game, setGame] = useState(start);
  // ახალი ადგილისთვის ფერს ირჩევს: { wrong } წინა, არასწორი არჩევანია. null, თუ არ ირჩევს.
  const [choice, setChoice] = useState(null);
  const dialogRef = useRef(null);
  const endRef = useRef(null);

  const isCalm = isSettled(game);
  const isDone = isCalm && isUnravelled(game);
  const hasEnded = isDone || isStuck(game);
  const isBlocked = !game.places.includes(null);
  const canAdd = !isDone && game.places.length < MAX_PLACES;
  const isChoosing = Boolean(choice) && !isDone;

  const getState = () => {
    if (isDone) return "done";
    if (isChoosing) return "choosing";
    if (hasEnded) return canAdd ? "full" : "stuck";
    return game.piles === start.piles ? "start" : "playing";
  };

  useEffect(() => {
    if (isCalm) return undefined;
    const timer = setInterval(() => setGame(advance), STEP_TIME);
    return () => clearInterval(timer);
  }, [isCalm]);

  useEffect(() => {
    if (hasEnded) {
      endRef.current?.focus();
      onSound(isDone ? "success" : "error");
    } else dialogRef.current.focus();
  }, [hasEnded, isDone, onSound]);

  const handleTake = (e, pile) => {
    if (isBlocked) return;
    setGame((prev) => takeSpool(prev, pile));
    // კლავიატურით მოთამაშე (მის click-ს detail 0 აქვს) იმავე რიგთან რჩება, სანამ იქ კოჭი დგას.
    const buttons = [...e.currentTarget.closest("ul").querySelectorAll("button")];
    const next = game.piles[pile].length > 1 ? null : buttons.find((button) => button !== e.currentTarget);
    if (e.detail !== 0) dialogRef.current.focus();
    else next?.focus();
  };

  const handleAdd = () => {
    setChoice({ wrong: null });
    dialogRef.current.focus();
  };

  const handleChoose = (color) => {
    if (!findNeeded(game).includes(color)) {
      onSound("error");
      setChoice({ wrong: color });
      return;
    }
    onSound("success");
    setGame((prev) => addPlace(prev, color));
    setChoice(null);
    dialogRef.current.focus();
  };

  // დამატებული ადგილები მოთამაშემ უკვე დაიმსახურა და თავიდან დაწყებისასაც რჩება.
  const handleRestart = () => setGame({ ...start, places: game.places.map(() => null) });

  const handleKeyDown = (e) => {
    if (e.key !== "Escape") return;
    // იგივე დაჭერა window-მდე რომ მივიდეს, მთელ ეკრანზე გაშლილ თამაშსაც დააპატარავებდა.
    e.stopPropagation();
    if (isDone) onDone();
    else if (isChoosing) setChoice(null);
    else onClose();
  };

  return (
    <div className="village-game__overlay village-game__overlay--page">
      <div
        ref={dialogRef}
        className="village-game__dialog village-game__dialog--rug"
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-rug"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <h2 id="village-rug">{isDone ? "ფარდაგი დაირღვა!" : "დაარღვიე ფარდაგი"}</h2>

        {isDone ? (
          <Yarn rug={start.rug} />
        ) : (
          <>
            <Loom rug={game.rug} places={game.places} />
            {isChoosing ? (
              <ColorChoice wrong={choice.wrong} onChoose={handleChoose} />
            ) : (
              <Piles piles={game.piles} isBlocked={isBlocked} onTake={handleTake} />
            )}
          </>
        )}

        <p className="village-game__feedback" role="status">
          {MESSAGES[getState()]}
        </p>

        <div className="village-game__actions">
          {isChoosing && (
            <button type="button" className="village-game__secondary" onClick={() => setChoice(null)}>
              უკან
            </button>
          )}
          {!isDone && !isChoosing && (
            <button type="button" className="village-game__secondary" onClick={onClose}>
              მოგვიანებით
            </button>
          )}
          {hasEnded && canAdd && !isChoosing && (
            <button type="button" className="village-game__secondary" onClick={handleRestart}>
              თავიდან სცადე
            </button>
          )}
          {canAdd && !isChoosing && (
            <button
              ref={endRef}
              type="button"
              className={hasEnded ? "village-game__primary" : "village-game__secondary"}
              onClick={handleAdd}
            >
              ადგილის დამატება
            </button>
          )}
          {hasEnded && !canAdd && (
            <button ref={endRef} type="button" className="village-game__primary" onClick={isDone ? onDone : handleRestart}>
              {isDone ? "გაგრძელება" : "თავიდან სცადე"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default RugDialog;

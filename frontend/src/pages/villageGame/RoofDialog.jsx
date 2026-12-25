import { useEffect, useRef, useState } from "react";
import {
  battensOf,
  EAVE,
  findLeaks,
  FLOOR,
  layDown,
  leakSpot,
  onSlope,
  SLOPE,
  SLOPE_LENGTH,
  slotsOf,
  VIEW,
} from "./roofSection";

const TONES = ["#7b8794", "#8995a0", "#6d7985", "#93a0ab", "#818d98"];
const ALONG_SLOPE = `translate(${EAVE.x} ${EAVE.y}) rotate(${-SLOPE})`;

// წვიმის ხაზები ორ სართულად: როცა ერთი ნახატს ჩასცდება, მეორე მის ადგილასაა.
const STREAKS = Array.from({ length: 34 }, (_, index) => {
  const [x, y] = [(index * 47 + 9) % VIEW.width, (index * 83) % VIEW.height];
  return `M${x} ${y}v14M${x} ${y - VIEW.height}v14`;
}).join("");

const MESSAGES = {
  laying: "დააჭირე ადგილს და სიპი ქვა დაიდება. კიდევ ერთხელ თუ დააჭერ, ქვას აიღებ.",
  leaking:
    "წვიმა შიგნით ჩადის: სადაც ქვედა ქვა ზედას ზემოდან ადევს, წყალი ქვეშ უვლის. აიღე ქვები და ისე დააწყვე, რომ ზედა ყოველთვის ქვედას ეფარებოდეს.",
  dry: "წვიმა ჩავიდა და შიგნით წვეთი არ შესულა: ყოველი ზედა ქვა ქვედას ეფარება!",
};

function House({ rows }) {
  return (
    <>
      <path d="M0 272H400V290H0z" fill="#8fae66" />
      <path d="M62 196L366 54L400 70V262H62z" fill="#e9dcc3" />
      <path d="M62 262H400V272H62z" fill="#8a5f3b" />
      <path d="M62 190L86 178V272H62z" fill="#767a80" />
      <path d="M62 204H86M62 218H86M62 232H86M62 246H86M62 260H86M74 188V204M70 218V232M78 232V246M72 246V260" stroke="#43464c" strokeWidth="1.5" />
      <path d="M362 50H376V262H362z" fill="#a87545" stroke="#6b4a30" strokeWidth="2" />
      <g transform={ALONG_SLOPE}>
        <rect x="-14" y="8" width={SLOPE_LENGTH + 12} height="11" fill="#a87545" stroke="#6b4a30" strokeWidth="2" />
        {[-6, ...battensOf(rows)].map((x) => (
          <rect key={x} x={x} y="0" width="10" height="8" fill="#c9965c" stroke="#6b4a30" strokeWidth="1.5" />
        ))}
      </g>
    </>
  );
}

function Slabs({ slabs }) {
  return slabs.map(({ row, corners }) => (
    <polygon
      key={row}
      points={corners.map((corner) => corner.join(",")).join(" ")}
      fill={TONES[row % TONES.length]}
      stroke="#4b525b"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ));
}

// წყალი ყოველ ქვაზე კეხიდან კარნიზისკენ მიდის. ქვედა კიდიდან ან მომდევნო ქვაზე ეცემა, ან, თუ
// ის ზემოდან ადევს, მის ქვეშ უვლის.
function Water({ slabs, leaks, rows }) {
  const eave = onSlope(slabs.find(({ row }) => row === 0).top.tail);
  return (
    <>
      <g transform={ALONG_SLOPE} className="village-game__water">
        {slabs.map(({ row, top: { head, tail } }) => (
          <path key={row} d={`M${head.x} ${head.y - 2}L${tail.x} ${tail.y - 2}`} />
        ))}
      </g>
      <path className="village-game__water" d={`M${eave.x - 1} ${eave.y}V272`} />
      {leaks.map((row) => {
        const { x, y } = leakSpot(row, rows);
        return (
          <g key={row} transform={`translate(${x} ${y})`} fill="#4f9bd6">
            <ellipse cy={FLOOR - y} rx="20" ry="4" />
            {[0, 1].map((drop) => (
              <path
                key={drop}
                className="village-game__leak"
                style={{ "--fall": `${FLOOR - y - 12}px`, animationDelay: `${drop * -0.45}s` }}
                d="M0 0q-6 9 0 13q6-4 0-13"
              />
            ))}
          </g>
        );
      })}
    </>
  );
}

function Slots({ rows, order, onToggle }) {
  const handleKeyDown = (e, row) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) onToggle(row);
  };

  return (
    <g transform={ALONG_SLOPE}>
      {slotsOf(rows).map(({ x, width }, row) => {
        const isLaid = order.includes(row);
        return (
          <g
            key={x}
            className="village-game__slot"
            role="button"
            tabIndex={0}
            aria-pressed={isLaid}
            aria-label={`სიპი ქვა, რიგი ${row + 1} ქვემოდან`}
            onClick={() => onToggle(row)}
            onKeyDown={(e) => handleKeyDown(e, row)}
          >
            <rect x={x + 2} y="-34" width={width - 4} height="44" rx="6" />
            {!isLaid && <path d={`M${x + width / 2 - 7} -12h14M${x + width / 2} -19v14`} />}
          </g>
        );
      })}
    </g>
  );
}

/**
 * RoofDialog
 * მოთამაშე სახურავზე სიპი ქვებს აწყობს და წვიმით ამოწმებს. სახურავი გვერდიდან, ჭრილში ჩანს,
 * რომ გამოჩნდეს, რომელი ქვა რომელს ეფარება და წყალი სად მიდის.
 *
 * @param {{ rows: number }} building
 * @param {(isDry: boolean) => void} onCheck
 * @param {() => void} onDone - სახურავი აღარ ჟონავს
 * @param {() => void} onClose
 */
function RoofDialog({ building, onCheck, onDone, onClose }) {
  const { rows } = building;
  // რიგები იმ თანმიმდევრობით, როგორითაც დაიდო.
  const [order, setOrder] = useState([]);
  const [isRaining, setIsRaining] = useState(false);
  const dialogRef = useRef(null);
  const continueRef = useRef(null);

  const slabs = layDown(order, rows);
  const leaks = isRaining ? findLeaks(order, rows) : [];
  const isDry = isRaining && leaks.length === 0;
  const state = isRaining ? (isDry ? "dry" : "leaking") : "laying";

  useEffect(() => {
    if (isDry) continueRef.current.focus();
    else dialogRef.current.focus();
  }, [isDry]);

  const handleToggle = (row) => {
    setIsRaining(false);
    setOrder((prev) => (prev.includes(row) ? prev.filter((other) => other !== row) : [...prev, row]));
  };

  const handleCheck = () => {
    setIsRaining(true);
    onCheck(findLeaks(order, rows).length === 0);
  };

  const handleKeyDown = (e) => {
    if (e.key !== "Escape") return;
    // იგივე დაჭერა window-მდე რომ მივიდეს, მთელ ეკრანზე გაშლილ თამაშსაც დააპატარავებდა.
    e.stopPropagation();
    if (isDry) onDone();
    else onClose();
  };

  return (
    <div className="village-game__overlay village-game__overlay--page">
      <div
        ref={dialogRef}
        className="village-game__dialog village-game__dialog--roof"
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-roof"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <h2 id="village-roof">დააწყვე სიპი ქვები</h2>

        <svg className="village-game__roof" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}>
          <rect width={VIEW.width} height={VIEW.height} fill={isRaining ? "#9fb1c0" : "#d3e6f3"} />
          {isRaining && <path className="village-game__rain" d={STREAKS} />}
          <House rows={rows} />
          <g transform={ALONG_SLOPE}>
            <Slabs slabs={slabs} />
          </g>
          {/* კეხის ქვა ყველაზე ზედა რიგს ეფარება. */}
          <path d="M338 44L372 28L400 41V29L372 16L338 32z" fill="#6d7985" stroke="#4b525b" strokeWidth="2" strokeLinejoin="round" />
          {isRaining && <Water slabs={slabs} leaks={leaks} rows={rows} />}
          {!isDry && <Slots rows={rows} order={order} onToggle={handleToggle} />}
        </svg>

        <p className="village-game__feedback" role="status">
          {MESSAGES[state]}
        </p>

        {isDry ? (
          <button ref={continueRef} type="button" className="village-game__primary" onClick={onDone}>
            გაგრძელება
          </button>
        ) : (
          <div className="village-game__actions">
            <button type="button" className="village-game__secondary" onClick={onClose}>
              მოგვიანებით
            </button>
            <button
              type="button"
              className="village-game__primary"
              onClick={handleCheck}
              disabled={order.length < rows || isRaining}
            >
              შეამოწმე წვიმით
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default RoofDialog;

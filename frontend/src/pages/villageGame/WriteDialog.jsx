import { useEffect, useRef, useState } from "react";
import { ART } from "./villageArt";

const MAX_LETTERS = 10;

const WAYS = [
  { id: "pick", label: "სიიდან არჩევა" },
  { id: "type", label: "აკრეფა" },
];

const explainMistake = (wrongWord, items) =>
  items.some(({ word }) => word === wrongWord)
    ? `„${wrongWord}“ სხვა რამეს ნიშნავს`
    : "ასე არ იწერება. სცადე კიდევ ან ქვას თავიდან შეხედე";

/**
 * WriteDialog
 * მოთამაშე საგანს სიტყვას აწერს: ან ქვებზე წაკითხული სიტყვებიდან ირჩევს, ან
 * თვითონ კრეფს. ასოები ღილაკებითაც იწერება, რადგან „ჰ̧“ ჩვეულებრივ
 * კლავიატურაზე არ არის, დანარჩენი კი კლავიატურითაც.
 */
function WriteDialog({ region, question, readWords, way, onWayChange, onSubmit, onClose }) {
  const { items, letters: allLetters } = region;
  const { item, wrongWord, solved } = question;
  const [letters, setLetters] = useState([]);
  const dialogRef = useRef(null);
  const continueRef = useRef(null);

  const isTyping = way === "type";
  const word = letters.join("");
  const isWrong = Boolean(wrongWord) && (isTyping ? word === wrongWord : readWords.includes(wrongWord));

  useEffect(() => {
    if (solved) continueRef.current?.focus();
    else dialogRef.current?.focus();
  }, [solved]);

  const add = (letter) => setLetters((prev) => (prev.length < MAX_LETTERS ? [...prev, letter] : prev));
  const erase = () => setLetters((prev) => prev.slice(0, -1));
  const submit = () => {
    if (word) onSubmit(word);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      // იგივე დაჭერა window-მდე რომ მივიდეს, მთელ ეკრანზე გაშლილ თამაშსაც დააპატარავებდა.
      e.stopPropagation();
      onClose();
    } else if (solved || !isTyping) return;
    else if (e.key === "Backspace") erase();
    // თუ ფოკუსი ღილაკზეა, Enter თვითონ ამ ღილაკს აჭერს.
    else if (e.key === "Enter" && e.target === dialogRef.current) submit();
    else if (allLetters.includes(e.key)) add(e.key);
  };

  // თაგვით დაჭერილმა ღილაკმა ფოკუსი არ უნდა წაიღოს, თორემ Enter სიტყვის
  // შემოწმების ნაცვლად იმავე ღილაკს კიდევ ერთხელ დააჭერდა.
  const keepFocus = (e) => e.preventDefault();

  return (
    <div className="village-game__overlay village-game__overlay--page">
      <div
        ref={dialogRef}
        className="village-game__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-write"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div className="village-game__subject">
          <img src={ART[item.id]} alt="" />
          <h2 id="village-write">წააწერე თუშურად: {item.translation}</h2>
        </div>

        {!solved && (
          <div className="village-game__ways" role="group" aria-label="როგორ წააწერ">
            {WAYS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === way}
                onMouseDown={keepFocus}
                onClick={() => onWayChange(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {(solved || isTyping) && (
          <p
            className={`village-game__word ${solved ? "is-right" : ""} ${isWrong ? "is-wrong" : ""}`}
            aria-label="შენი სიტყვა"
            aria-live="polite"
          >
            {solved ? item.word : word}
          </p>
        )}

        {!solved && isTyping && (
          <div className="village-game__letters">
            {allLetters.map((letter) => (
              <button key={letter} type="button" onMouseDown={keepFocus} onClick={() => add(letter)}>
                {letter}
              </button>
            ))}
          </div>
        )}

        {!solved && !isTyping && readWords.length > 0 && (
          <div className="village-game__choices">
            {readWords.map((readWord) => (
              <button
                key={readWord}
                type="button"
                className={readWord === wrongWord ? "is-wrong" : ""}
                onClick={() => onSubmit(readWord)}
              >
                {readWord}
              </button>
            ))}
          </div>
        )}

        {!solved && !isTyping && readWords.length === 0 && (
          <p className="village-game__empty">სია ჯერ ცარიელია. მიდი ქვასთან და სიტყვა წაიკითხე.</p>
        )}

        <p className="village-game__feedback" role="status">
          {solved && `სწორია! ${item.word} — ${item.translation}`}
          {isWrong && explainMistake(wrongWord, items)}
          {solved && item.reward && <span className="village-game__reward">{item.reward}</span>}
        </p>

        {solved ? (
          <button ref={continueRef} type="button" className="village-game__primary" onClick={onClose}>
            გაგრძელება
          </button>
        ) : (
          <div className="village-game__actions">
            <button type="button" className="village-game__secondary" onClick={onClose}>
              მოგვიანებით
            </button>
            {isTyping && (
              <>
                <button
                  type="button"
                  className="village-game__secondary village-game__erase"
                  aria-label="ბოლო ასოს წაშლა"
                  onMouseDown={keepFocus}
                  onClick={erase}
                  disabled={!word}
                >
                  ⌫
                </button>
                <button type="button" className="village-game__primary" onClick={submit} disabled={!word}>
                  წააწერე
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default WriteDialog;

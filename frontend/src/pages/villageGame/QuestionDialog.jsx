import { useEffect, useRef } from "react";
import { ART } from "./villageArt";

function QuestionDialog({ question, onAnswer, onClose }) {
  const { item, options, wrong, solved } = question;
  const dialogRef = useRef(null);
  const continueRef = useRef(null);

  // ფოკუსი ფანჯარაზე გადადის და არა რომელიმე პასუხზე, რომ პირველი
  // ვარიანტი სწორ პასუხად არ მოგვეჩვენოს.
  useEffect(() => {
    if (solved) continueRef.current?.focus();
    else dialogRef.current?.focus();
  }, [solved]);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      onClose();
      return;
    }
    const option = options[Number(e.key) - 1];
    if (option) onAnswer(option);
  };

  return (
    <div className="village-game__overlay">
      <div
        ref={dialogRef}
        className="village-game__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-question"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <img src={ART[item.id]} alt={item.translation} className="village-game__picture" />

        <h2 id="village-question">როგორ არის თუშურად „{item.translation}“?</h2>

        <div className="village-game__options">
          {options.map((option, index) => {
            const isRight = solved && option === item.word;
            const isWrong = wrong.includes(option);
            return (
              <button
                key={option}
                type="button"
                className={`village-game__option ${isRight ? "is-right" : ""} ${isWrong ? "is-wrong" : ""}`}
                onClick={() => onAnswer(option)}
                disabled={solved || isWrong}
              >
                <span className="village-game__option-number">{index + 1}</span>
                {option}
              </button>
            );
          })}
        </div>

        <p className="village-game__feedback" role="status">
          {solved && `სწორია! ${item.word} — ${item.translation}`}
          {!solved && wrong.length > 0 && "არასწორია, სცადე კიდევ"}
        </p>

        {solved ? (
          <button ref={continueRef} type="button" className="village-game__primary" onClick={onClose}>
            გაგრძელება
          </button>
        ) : (
          <button type="button" className="village-game__secondary" onClick={onClose}>
            მოგვიანებით
          </button>
        )}
      </div>
    </div>
  );
}

export default QuestionDialog;

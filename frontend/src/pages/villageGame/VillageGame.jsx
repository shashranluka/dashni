import { useEffect, useRef, useState } from "react";
import { createVillageGame } from "./createVillageGame";
import { ITEMS, pickOptions } from "./villageMap";
import DirectionPad from "./DirectionPad";
import QuestionDialog from "./QuestionDialog";
import "./VillageGame.scss";

const FONT_SAMPLE = ITEMS.map(({ word }) => word).join("");

const playSound = (name) => {
  // თუ ბრაუზერმა ხმა დაბლოკა, თამაში უხმოდ გრძელდება.
  new Audio(`/sounds/${name}.mp3`).play().catch(() => {});
};

function VillageGame() {
  const stageRef = useRef(null);
  const gameRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [question, setQuestion] = useState(null);
  const [found, setFound] = useState([]);
  const [missed, setMissed] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      // canvas შრიფტის ჩატვირთვას თავად არ ელოდება, ამიტომ წინასწარ ვითხოვთ.
      await document.fonts.load('24px "ICL Symbol"', FONT_SAMPLE).catch(() => {});
      if (cancelled) return;

      try {
        gameRef.current = createVillageGame(stageRef.current, {
          onReady: () => setStatus("ready"),
          onError: () => setStatus("error"),
          onMeet: (id) => {
            const item = ITEMS.find((candidate) => candidate.id === id);
            setQuestion({ item, options: pickOptions(item), wrong: [], solved: false });
          },
        });
      } catch (error) {
        console.error("თამაში ვერ გაეშვა:", error);
        setStatus("error");
      }
    };
    start();

    return () => {
      cancelled = true;
      gameRef.current?.destroy();
      gameRef.current = null;
    };
  }, []);

  const handleAnswer = (word) => {
    const { item, wrong, solved } = question;
    if (solved || wrong.includes(word)) return;

    if (word === item.word) {
      playSound("success");
      setQuestion({ ...question, solved: true });
      setFound((prev) => [...prev, item.id]);
      gameRef.current.markFound(item.id);
    } else {
      playSound("error");
      setQuestion({ ...question, wrong: [...wrong, word] });
      setMissed((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    }
  };

  const isFinished = found.length === ITEMS.length && !question;

  const handleClose = () => {
    setQuestion(null);
    // ბოლო სიტყვის შემდეგ თამაში გაჩერებული რჩება: შედეგის ფანჯარა ჩანს.
    if (found.length < ITEMS.length) gameRef.current.resume();
  };

  const handleStartOver = () => {
    setFound([]);
    setMissed([]);
    gameRef.current.startOver();
  };

  return (
    <div className="village-game">
      <div className="village-game__header">
        <h1>სიტყვები სოფელში</h1>
        <p className="village-game__score">
          ნაპოვნია: <strong>{found.length}/{ITEMS.length}</strong>
        </p>
      </div>
      <p className="village-game__hint">იარე ისრებით და მიუახლოვდი საგანს, რომელსაც „?“ ადგას.</p>

      <div className="village-game__stage">
        <div ref={stageRef} className="village-game__canvas" />

        {status === "loading" && <p className="village-game__message">იტვირთება…</p>}
        {status === "error" && (
          <p className="village-game__message" role="alert">
            თამაში ვერ ჩაიტვირთა. განაახლე გვერდი და სცადე თავიდან.
          </p>
        )}

        {status === "ready" && !question && !isFinished && (
          <DirectionPad onChange={(direction, pressed) => gameRef.current?.setDirection(direction, pressed)} />
        )}

        {question && (
          <QuestionDialog
            key={question.item.id}
            question={question}
            onAnswer={handleAnswer}
            onClose={handleClose}
          />
        )}

        {isFinished && (
          <div className="village-game__overlay">
            <div className="village-game__dialog" role="status">
              <h2>ყველა სიტყვა იპოვე!</h2>
              <ul className="village-game__words">
                {ITEMS.map(({ id, word, translation }) => (
                  <li key={id}>
                    <strong>{word}</strong> — {translation}
                  </li>
                ))}
              </ul>
              <p className="village-game__feedback">
                პირველივე ცდაზე გამოიცანი: {ITEMS.length - missed.length}/{ITEMS.length}
              </p>
              <button type="button" className="village-game__primary" onClick={handleStartOver}>
                თავიდან თამაში
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default VillageGame;

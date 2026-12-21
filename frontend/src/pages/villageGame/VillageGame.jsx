import { useEffect, useRef, useState } from "react";
import { createVillageGame } from "./createVillageGame";
import { DOORS, ITEMS, PLACES, START_PLACE } from "./places";
import ActionButton from "./ActionButton";
import DirectionPad from "./DirectionPad";
import MiniMap, { MiniMapLegend } from "./MiniMap";
import WriteDialog from "./WriteDialog";
import "./VillageGame.scss";

const FONT_SAMPLE = ITEMS.map(({ word }) => word).join("");

const playSound = (name) => {
  // თუ ბრაუზერმა ხმა დაბლოკა, თამაში უხმოდ გრძელდება.
  new Audio(`/sounds/${name}.mp3`).play().catch(() => {});
};

function VillageGame() {
  const stageRef = useRef(null);
  const gameRef = useRef(null);
  const mapHeroRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [placeId, setPlaceId] = useState(START_PLACE);
  const [stones, setStones] = useState([]);
  const [read, setRead] = useState([]);
  const [nearId, setNearId] = useState(null);
  // ცხოველები, რომლებიც თავიანთ ადგილას აღარ არიან; null ნიშნავს, რომ პერსონაჟთან ერთად არიან.
  const [movedItems, setMovedItems] = useState({});
  const [isLooking, setIsLooking] = useState(false);
  const [question, setQuestion] = useState(null);
  const [way, setWay] = useState("pick");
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
          onMove: (x, y) => mapHeroRef.current?.setAttribute("transform", `translate(${x} ${y})`),
          onScatter: setStones,
          onRead: (id) => setRead((prev) => (prev.includes(id) ? prev : [...prev, id])),
          onNear: setNearId,
          onItemMove: (id, spot) => setMovedItems((prev) => ({ ...prev, [id]: spot })),
          onLook: setIsLooking,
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

  const nearItem = ITEMS.find(({ id }) => id === nearId && !found.includes(id));
  const readyItem = ITEMS.find(({ id, action }) => id === nearId && action && found.includes(id));
  const isRiding = movedItems.horse === null;
  const nearDoor = DOORS.find(({ id }) => id === nearId);
  const readWords = read.map((id) => ITEMS.find((item) => item.id === id).word);

  const handleWrite = () => {
    gameRef.current.pause();
    setQuestion({ item: nearItem, wrongWord: null, solved: false });
  };

  const handleEnter = () => {
    gameRef.current.enter(nearDoor.to);
    setPlaceId(nearDoor.to);
  };

  const handleSubmit = (word) => {
    const { item } = question;

    if (word === item.word) {
      playSound("success");
      setQuestion({ ...question, solved: true });
      setFound((prev) => [...prev, item.id]);
      gameRef.current.markFound(item.id);
    } else {
      playSound("error");
      setQuestion({ ...question, wrongWord: word });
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
    setRead([]);
    setMovedItems({});
    setPlaceId(START_PLACE);
    gameRef.current.startOver();
  };

  return (
    <div className="village-game">
      <div className="village-game__header">
        <h1>სიტყვები სოფელში</h1>
        <p className="village-game__score">
          წაწერილია: <strong>{found.length}/{ITEMS.length}</strong>
        </p>
      </div>
      <p className="village-game__hint">
        წაიკითხე თუშური სიტყვები ქვებზე და დაიმახსოვრე. მერე იპოვე, რასაც ისინი ნიშნავს, გარეთ ან სახლში, და წააწერე.
      </p>

      <div className="village-game__stage">
        <div ref={stageRef} className="village-game__canvas" />

        {status === "loading" && <p className="village-game__message">იტვირთება…</p>}
        {status === "error" && (
          <p className="village-game__message" role="alert">
            თამაში ვერ ჩაიტვირთა. განაახლე გვერდი და სცადე თავიდან.
          </p>
        )}

        {status === "ready" && !question && !isFinished && !isLooking && (
          <DirectionPad onChange={(direction, pressed) => gameRef.current?.setDirection(direction, pressed)} />
        )}

        {nearItem && !question && (
          <ActionButton
            key={nearId}
            label="წააწერე"
            description={`წააწერე სიტყვა: ${nearItem.translation}`}
            onClick={handleWrite}
          />
        )}
        {readyItem && !question && !isFinished && (
          <ActionButton key={nearId} label={readyItem.action} onClick={() => gameRef.current.act(nearId)} />
        )}
        {nearDoor && <ActionButton key={nearId} label={nearDoor.label} onClick={handleEnter} />}

        {isRiding && !question && !isFinished && !isLooking && (
          <button
            type="button"
            className="village-game__dismount"
            aria-label="ჩამოდი ცხენიდან"
            onClick={() => gameRef.current.dismount()}
          >
            ჩამოდი
          </button>
        )}

        {question && (
          <WriteDialog
            question={question}
            readWords={readWords}
            way={way}
            onWayChange={setWay}
            onSubmit={handleSubmit}
            onClose={handleClose}
          />
        )}

        {isFinished && (
          <div className="village-game__overlay">
            <div className="village-game__dialog village-game__dialog--result" role="status">
              <h2>ყველა სიტყვა წააწერე!</h2>
              <ul className="village-game__words">
                {ITEMS.map(({ id, word, translation }) => (
                  <li key={id}>
                    <strong>{word}</strong> — {translation}
                  </li>
                ))}
              </ul>
              <p className="village-game__feedback">
                პირველივე ცდაზე დაწერე: {ITEMS.length - missed.length}/{ITEMS.length}
              </p>
              <button type="button" className="village-game__primary" onClick={handleStartOver}>
                თავიდან თამაში
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="village-game__footer">
        <MiniMap
          key={placeId}
          place={PLACES[placeId]}
          heroRef={mapHeroRef}
          stones={stones}
          readIds={read}
          foundIds={found}
          movedItems={movedItems}
        />
        <MiniMapLegend place={PLACES[placeId]} />
      </div>
    </div>
  );
}

export default VillageGame;

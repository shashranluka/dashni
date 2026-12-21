import { Fragment, useEffect, useRef, useState } from "react";
import { createVillageGame } from "./createVillageGame";
import { HEROES } from "./heroes";
import { DOORS, ITEMS, PLACES, START_PLACE } from "./places";
import ActionButton from "./ActionButton";
import Controls from "./Controls";
import MiniMap, { MiniMapLegend } from "./MiniMap";
import Stick from "./Stick";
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
  const heroMarksRef = useRef({});
  const [status, setStatus] = useState("loading");
  const [placeId, setPlaceId] = useState(START_PLACE);
  const [stones, setStones] = useState([]);
  const [read, setRead] = useState([]);
  // რომელ საგანთან ან კართან დგას თითო პერსონაჟი.
  const [near, setNear] = useState({});
  const [riders, setRiders] = useState([]);
  // ცხოველები, რომლებიც თავიანთ ადგილას აღარ არიან; null ნიშნავს, რომ პერსონაჟებთან ერთად არიან.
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
          onMove: (heroId, x, y) => heroMarksRef.current[heroId]?.setAttribute("transform", `translate(${x} ${y})`),
          onScatter: setStones,
          onRead: (id) => setRead((prev) => (prev.includes(id) ? prev : [...prev, id])),
          onNear: (heroId, id) => setNear((prev) => ({ ...prev, [heroId]: id })),
          onRide: setRiders,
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

  const isFinished = found.length === ITEMS.length && !question;
  const isPlaying = status === "ready" && !question && !isFinished && !isLooking;
  const readWords = read.map((id) => ITEMS.find((item) => item.id === id).word);

  const handleWrite = (item, heroId) => {
    gameRef.current.pause();
    setQuestion({ item, heroId, wrongWord: null, solved: false });
  };

  const handleEnter = (placeTo) => {
    gameRef.current.enter(placeTo);
    setPlaceId(placeTo);
  };

  // რა შეუძლია პერსონაჟს ახლა გააკეთოს; null, თუ არაფერი.
  const actionOf = ({ id: heroId }) => {
    const door = DOORS.find(({ id }) => id === near[heroId]);
    if (door) return { label: door.label, onClick: () => handleEnter(door.to) };

    const item = ITEMS.find(({ id }) => id === near[heroId]);
    if (item && !found.includes(item.id)) {
      return {
        label: "წააწერე",
        description: `წააწერე სიტყვა: ${item.translation}`,
        onClick: () => handleWrite(item, heroId),
      };
    }
    if (item?.action) return { label: item.action, onClick: () => gameRef.current.act(heroId, item.id) };
    if (riders.includes(heroId)) {
      return { label: "ჩამოდი", description: "ჩამოდი ცხენიდან", onClick: () => gameRef.current.dismount(heroId) };
    }
    return null;
  };

  // თითო პერსონაჟს თავისი მოქმედების კლავიში აქვს. ფოკუსი სადაც არ უნდა იყოს,
  // მუშაობს, გარდა ღილაკისა და ბმულისა: იქ ეს კლავიშები თვითონ მათ აჭერს.
  useEffect(() => {
    if (!isPlaying) return undefined;

    const handleKeyDown = (e) => {
      const hero = HEROES.find(({ action }) => action.code === e.code);
      if (!hero || e.repeat || e.target.closest("a, button, input, textarea, select")) return;
      // Space გვერდს აღარ ჩამოაგორებს.
      e.preventDefault();
      actionOf(hero)?.onClick();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleSubmit = (word) => {
    const { item, heroId } = question;

    if (word === item.word) {
      playSound("success");
      setQuestion({ ...question, solved: true });
      setFound((prev) => [...prev, item.id]);
      gameRef.current.markFound(item.id, heroId);
    } else {
      playSound("error");
      setQuestion({ ...question, wrongWord: word });
      setMissed((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    }
  };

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
        გოგო და ბიჭი ერთად მართე. ქვებზე წაიკითხე თუშური სიტყვები, დაიმახსოვრე და წააწერე იმას, რასაც ნიშნავს.
      </p>

      <div className="village-game__stage">
        <div ref={stageRef} className="village-game__canvas" />

        {status === "loading" && <p className="village-game__message">იტვირთება…</p>}
        {status === "error" && (
          <p className="village-game__message" role="alert">
            თამაში ვერ ჩაიტვირთა. განაახლე გვერდი და სცადე თავიდან.
          </p>
        )}

        {isPlaying &&
          HEROES.map((hero) => {
            const action = actionOf(hero);
            return (
              <Fragment key={hero.id}>
                <Stick hero={hero} onChange={(heroId, direction) => gameRef.current?.setStick(heroId, direction)} />
                {action && <ActionButton hero={hero} {...action} />}
              </Fragment>
            );
          })}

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
          heroMarks={heroMarksRef}
          stones={stones}
          readIds={read}
          foundIds={found}
          movedItems={movedItems}
        />
        <MiniMapLegend place={PLACES[placeId]} />
        <Controls />
      </div>
    </div>
  );
}

export default VillageGame;

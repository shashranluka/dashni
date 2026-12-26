import { useEffect, useRef, useState } from "react";
import { createVillageGame } from "./createVillageGame";
import ActionButton from "./ActionButton";
import Controls from "./Controls";
import FullButton from "./FullButton";
import HelperChoice from "./HelperChoice";
import { HELPERS, SWITCH_KEY } from "./helpers";
import { PARTNER } from "./heroes";
import MapButton from "./MapButton";
import MapDialog from "./MapDialog";
import RoofDialog from "./RoofDialog";
import RugDialog from "./RugDialog";
import { MAP_KEY } from "./mapKey";
import Stick from "./Stick";
import { FULL_KEY } from "./useFullScreen";
import WriteDialog from "./WriteDialog";
import ZoomButtons from "./ZoomButtons";
import { CLOSER_KEYS, FARTHER_KEYS, ZOOM_STEP } from "./zoomKeys";

const playSound = (name) => {
  // თუ ბრაუზერმა ხმა დაბლოკა, თამაში უხმოდ გრძელდება.
  new Audio(`/sounds/${name}.mp3`).play().catch(() => {});
};

/**
 * GameRound
 * ერთი თამაში არჩეულ მხარეში, თავიდან ბოლომდე. ახალი თამაშისთვის კომპონენტი
 * თავიდან იქმნება, ამიტომ აქ არაფრის უკან დაბრუნება არ სჭირდება.
 */
function GameRound({ region, isFull, onToggleFull, onPlayAgain, onLeave }) {
  const { hero, items, doors, chores, extras, extrasNote, places } = region;
  const stageRef = useRef(null);
  const gameRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [place, setPlace] = useState(places[0]);
  const [read, setRead] = useState([]);
  // რომელ საგანთან ან კართან დგას პერსონაჟი, რისი გაკეთება შეიძლება იქ და გოგოს ჯერი ხომ არ არის.
  const [{ nearId, nearAction, isForPartner }, setNear] = useState({ nearId: null, nearAction: null, isForPartner: false });
  const [isRiding, setIsRiding] = useState(false);
  // აღვირი: near, led, busy ან null, იხილე onReins.
  const [reins, setReins] = useState(null);
  // კამერა ბოლომდეა მიახლოებული (near) ან დაშორებული (far).
  const [cameraEnd, setCameraEnd] = useState(null);
  // რომელი ცხოველი ეხმარება ახლა პერსონაჟს; null, სანამ არცერთს აწერია სახელი.
  const [helperId, setHelperId] = useState(null);
  // სად იყო ყველაფერი, როცა რუკა გაიხსნა; null, თუ დახურულია.
  const [mapSpots, setMapSpots] = useState(null);
  // რომელ შენობას ხურავს ახლა სიპი ქვით; null, თუ არცერთს.
  const [roofing, setRoofing] = useState(null);
  // ფარდაგის დარღვევის ფანჯარა ღიაა.
  const [isUnravelling, setIsUnravelling] = useState(false);
  const [question, setQuestion] = useState(null);
  const [way, setWay] = useState("pick");
  const [found, setFound] = useState([]);
  const [missed, setMissed] = useState([]);
  const [finishedJobs, setFinishedJobs] = useState([]);
  // შედეგი ნახა და სურვილისამებრ საქმეებს აგრძელებს.
  const [isStaying, setIsStaying] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      // canvas შრიფტის ჩატვირთვას თავად არ ელოდება, ამიტომ წინასწარ ვითხოვთ.
      const words = region.items.map(({ word }) => word).join("");
      await document.fonts.load('24px "ICL Symbol"', words).catch(() => {});
      if (cancelled) return;

      try {
        gameRef.current = createVillageGame(stageRef.current, region, {
          onReady: () => setStatus("ready"),
          onError: () => setStatus("error"),
          onRead: (id) => setRead((prev) => (prev.includes(id) ? prev : [...prev, id])),
          onNear: (id, label, isPartnerTurn) => setNear({ nearId: id, nearAction: label, isForPartner: isPartnerTurn }),
          onFinish: (job) => setFinishedJobs((prev) => [...prev, job]),
          onRoof: (building) => {
            gameRef.current.pause();
            setRoofing(building);
          },
          onRug: () => {
            gameRef.current.pause();
            setIsUnravelling(true);
          },
          onRide: setIsRiding,
          onReins: setReins,
          onCameraEnd: setCameraEnd,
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
  }, [region]);

  useEffect(() => gameRef.current?.fitSize(), [isFull]);

  const isFinished = found.length === items.length && chores.every((job) => finishedJobs.includes(job));
  const canStay = extras.some((job) => !finishedJobs.includes(job));
  const hasResult = isFinished && !question && !(isStaying && canStay);
  const hasDialog = Boolean(question || mapSpots || roofing || isUnravelling || hasResult);
  const isPlaying = status === "ready" && !hasDialog;
  // სახლში დამხმარე არ შედის.
  const helpers = HELPERS.filter(({ id }) => found.includes(id) && place.items.some((item) => item.id === id));
  const helper = helpers.find(({ id }) => id === helperId) ?? null;
  const readWords = read.map((id) => items.find((item) => item.id === id).word);

  const handleWrite = (item) => {
    gameRef.current.pause();
    setQuestion({ item, wrongWord: null, solved: false });
  };

  const handleOpenMap = () => {
    gameRef.current.pause();
    setMapSpots(gameRef.current.survey());
  };

  const handleCloseMap = () => {
    setMapSpots(null);
    gameRef.current.resume();
  };

  const handleEnter = (placeId) => {
    gameRef.current.enter(placeId);
    setPlace(places.find(({ id }) => id === placeId));
  };

  const handleChooseHelper = (id) => {
    if (id === helperId) return;
    setHelperId(id);
    gameRef.current.setHelper(id);
  };

  // შედეგის ფანჯრის უკან თამაში აღარ გრძელდება.
  useEffect(() => {
    if (hasResult) gameRef.current.pause();
  }, [hasResult]);

  const handleStay = () => {
    setIsStaying(true);
    gameRef.current.resume();
  };

  const nearItem = items.find(({ id }) => id === nearId);
  const isUnnamed = Boolean(nearItem) && !found.includes(nearId);

  // რა შეუძლია პერსონაჟს ახლა გააკეთოს; null, თუ არაფერი.
  const findAction = () => {
    const door = doors.find(({ id }) => id === nearId);
    if (door) return { label: door.label, onClick: () => handleEnter(door.to) };

    if (isUnnamed) {
      return {
        label: "წააწერე",
        description: `წააწერე სიტყვა: ${nearItem.translation}`,
        onClick: () => handleWrite(nearItem),
      };
    }
    if (nearAction && !isForPartner) return { label: nearAction, onClick: () => gameRef.current.act(nearId) };
    if (isRiding) return { label: "ჩამოდი", description: "ჩამოდი ცხენიდან", onClick: () => gameRef.current.dismount() };
    return null;
  };
  const action = findAction();

  // დამხმარის ღილაკი. როცა გოგოს ჯერია, იმავე ადგილას და კლავიშზე მისი საქმეა.
  const findHelperAction = () => {
    if (isForPartner) return { character: PARTNER, label: nearAction, onClick: () => gameRef.current.actPartner() };
    if (!helper || (helper.id === "horse" && (isRiding || reins === "busy"))) return null;
    if (helper.id === "horse" && reins) {
      const label = reins === "led" ? "გაუშვი აღვირი" : "აღვირით წაიყვანე";
      return { character: helper, label, onClick: () => gameRef.current.toggleReins() };
    }
    // ძაღლი იმ საგნის ქვას ეძებს, რომელთანაც პერსონაჟი დგას. სხვაგან, ცხენივით, უბრალოდ მოდის.
    if (helper.id === "dog" && isUnnamed) {
      return {
        character: helper,
        label: "მოძებნე ქვა",
        description: `მოძებნე ქვა: ${nearItem.translation}`,
        onClick: () => gameRef.current.searchStone(nearId),
      };
    }
    return { character: helper, label: "მოდი აქ", onClick: () => gameRef.current.callHelper() };
  };
  const helperAction = findHelperAction();

  const handleSwitchHelper = () => {
    const other = helpers.find(({ id }) => id !== helperId);
    if (other) handleChooseHelper(other.id);
  };

  const handleCloser = () => gameRef.current.zoomBy(ZOOM_STEP);
  const handleFarther = () => gameRef.current.zoomBy(1 / ZOOM_STEP);

  // ფოკუსი სადაც არ უნდა იყოს, კლავიშები მუშაობს, გარდა ღილაკისა და ბმულისა: იქ
  // Enter და Space თვითონ მათ აჭერს.
  useEffect(() => {
    if (!isPlaying) return undefined;

    const handlers = {
      [hero.action.code]: action?.onClick,
      [HELPERS[0].action.code]: helperAction?.onClick,
      [SWITCH_KEY.code]: handleSwitchHelper,
      [MAP_KEY.code]: handleOpenMap,
      [FULL_KEY.code]: onToggleFull,
      ...Object.fromEntries(CLOSER_KEYS.map((code) => [code, handleCloser])),
      ...Object.fromEntries(FARTHER_KEYS.map((code) => [code, handleFarther])),
      ...(isFull && { Escape: onToggleFull }),
    };
    const handleKeyDown = (e) => {
      const hasModifier = e.ctrlKey || e.metaKey || e.altKey;
      if (!(e.code in handlers) || hasModifier || e.target.closest("a, button, input, textarea, select")) return;
      e.preventDefault();
      if (!e.repeat) handlers[e.code]?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleSubmit = (word) => {
    const { item } = question;

    if (word === item.word) {
      playSound("success");
      setQuestion({ ...question, solved: true });
      setFound((prev) => [...prev, item.id]);
      gameRef.current.markFound(item.id);
      // პირველივე ცხოველი მაშინვე დამხმარე ხდება, მეორეს კი მოთამაშე თვითონ ირჩევს.
      if (!helperId && HELPERS.some(({ id }) => id === item.id)) handleChooseHelper(item.id);
    } else {
      playSound("error");
      setQuestion({ ...question, wrongWord: word });
      setMissed((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    }
  };

  const handleClose = () => {
    setQuestion(null);
    gameRef.current.resume();
  };

  const handleCloseRoof = () => {
    setRoofing(null);
    gameRef.current.resume();
  };

  const handleRoofDone = () => {
    gameRef.current.finishRoof(roofing.id);
    handleCloseRoof();
  };

  const handleCloseRug = () => {
    setIsUnravelling(false);
    gameRef.current.resume();
  };

  const handleRugDone = () => {
    gameRef.current.finishRug();
    handleCloseRug();
  };

  const handleLeave = () => {
    const hasNothingToLose = found.length === 0 || isFinished;
    if (hasNothingToLose || window.confirm("ამ თამაშში დაწერილი სიტყვები დაიკარგება. აირჩევ სხვა ადგილს?")) onLeave();
  };

  return (
    <>
      <div className="village-game__header">
        <h1>სიტყვები სოფელში: {region.name}</h1>
        <p className="village-game__score">
          წაწერილია: <strong>{found.length}/{items.length}</strong>
        </p>
      </div>
      <p className="village-game__hint">
        ქვებზე წაიკითხე თუშური სიტყვები, დაიმახსოვრე და წააწერე იმას, რასაც ნიშნავს.{" "}
        <button type="button" className="village-game__link" onClick={handleLeave}>
          სხვა ადგილი
        </button>
      </p>

      <div className="village-game__stage">
        {/* სანამ ნახატები ჩაიტვირთება, canvas შავია და „იტვირთება“ ზედ არ იკითხებოდა. */}
        <div
          ref={stageRef}
          className="village-game__canvas"
          style={{ visibility: status === "ready" ? "visible" : "hidden" }}
        />

        {status === "loading" && <p className="village-game__message">იტვირთება…</p>}
        {status === "error" && (
          <p className="village-game__message" role="alert">
            თამაში ვერ ჩაიტვირთა. განაახლე გვერდი და სცადე თავიდან.
          </p>
        )}

        {isPlaying && (
          <>
            <Stick character={hero} onChange={(direction) => gameRef.current?.setStick(direction)} />
            {action && <ActionButton character={hero} {...action} />}
            {helper && (
              <Stick
                key={helper.id}
                character={helper}
                onChange={(direction) => gameRef.current?.setHelperStick(direction)}
              />
            )}
            {helpers.length > 1 && (
              <HelperChoice helpers={helpers} activeId={helperId} onChoose={handleChooseHelper} />
            )}
            {helperAction && <ActionButton {...helperAction} />}
            <ZoomButtons end={cameraEnd} onCloser={handleCloser} onFarther={handleFarther} />
          </>
        )}

        {!hasDialog && (
          <div className="village-game__tools">
            {/* სათაური და ანგარიში მთელ ეკრანზე გაშლილ თამაშს უკან რჩება. */}
            {isFull && (
              <p className="village-game__tally">
                <span>წაწერილია: </span>
                {found.length}/{items.length}
              </p>
            )}
            {isPlaying && <MapButton onClick={handleOpenMap} />}
            <FullButton isFull={isFull} onClick={onToggleFull} />
          </div>
        )}

        {mapSpots && (
          <MapDialog
            place={place}
            hero={hero}
            spots={mapSpots}
            readIds={read}
            foundIds={found}
            onClose={handleCloseMap}
          />
        )}

        {roofing && (
          <RoofDialog
            building={roofing}
            onCheck={(isDry) => playSound(isDry ? "success" : "error")}
            onDone={handleRoofDone}
            onClose={handleCloseRoof}
          />
        )}

        {isUnravelling && <RugDialog onSound={playSound} onDone={handleRugDone} onClose={handleCloseRug} />}

        {question && (
          <WriteDialog
            region={region}
            question={question}
            readWords={readWords}
            way={way}
            onWayChange={setWay}
            onSubmit={handleSubmit}
            onClose={handleClose}
          />
        )}

        {hasResult && (
          <div className="village-game__overlay">
            <div className="village-game__dialog village-game__dialog--result" role="status">
              <h2>ყველა სიტყვა წააწერე!</h2>
              <ul className="village-game__words">
                {items.map(({ id, word, translation }) => (
                  <li key={id}>
                    <strong>{word}</strong> — {translation}
                  </li>
                ))}
              </ul>
              <p className="village-game__feedback">
                პირველივე ცდაზე დაწერე: {items.length - missed.length}/{items.length}
              </p>
              {canStay && <p className="village-game__feedback">{extrasNote}</p>}
              <div className="village-game__actions">
                <button type="button" className="village-game__secondary" onClick={onLeave}>
                  სხვა ადგილი
                </button>
                {canStay && (
                  <button type="button" className="village-game__secondary" onClick={handleStay}>
                    თამაშის გაგრძელება
                  </button>
                )}
                <button type="button" className="village-game__primary" onClick={onPlayAgain}>
                  თავიდან თამაში
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Controls characters={helper ? [helper, hero] : [hero]} />
    </>
  );
}

export default GameRound;

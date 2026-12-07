import { useMemo, useState } from "react";
import AnkiLikeGame from "../../components/AnkiLikeGame/AnkiLikeGame";
import MessyDictionary from "../../components/messyDictionary/MessyDictionary";

// ერთ რაუნდში სიტყვების რაოდენობა: Anki-ში (დახარისხება, შემოწმება) და ბარათების თამაშში.
const SORT_ROUND_SIZE = 20;
const CARDS_ROUND_SIZE = 8;

const GAME_TITLES = {
  sort: "რომელს იცნობ?",
  cards: "ბარათები",
  check: "შემოწმება",
};

const GAME_HINTS = {
  sort: "ნაცნობ სიტყვაზე დააჭირე „ნასწავლი“, უცნობზე — „სასწავლი“. ბოლოს დააჭირე „შენახვა“, რომ შედეგი შეინახოს.",
  cards: "იპოვე თითოეული სიტყვის წყვილი. ეს ვარჯიშია და სტატუსს არ ცვლის: როცა სიტყვებს ისწავლი, გადადი „შემოწმებაზე“.",
  check: "რომელიც უკვე იცი, მონიშნე „ნასწავლი“-თი, დანარჩენი — „სასწავლი“-თი. ბოლოს დააჭირე „შენახვა“.",
};

// შემთხვევითი რიგით პირველი count ელემენტი.
const pickRandom = (items, count) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
};

// ლექსიკონის ჩანაწერი თამაშის ფორმატში: თარგმანად განმარტებაა, წყარო — vocabulary (სტატუსის შესანახად).
const toGameWord = (entry) => ({
  id: entry.id,
  word: entry.word,
  the_word: entry.word,
  translation: entry.definition,
  source: "vocabulary",
});

// ტექსტის სწავლა სამ ნაბიჯად: ახალი სიტყვების დახარისხება → სასწავლის ვარჯიში და შემოწმება → ტექსტის წაკითხვა.
// words — GET /texts/:id/words-ის სიტყვები; საკუთარი სახელები (learnable: false) თამაშსა და პროგრესში არ შედის.
// onSaved — შენახვის შემდეგ პროგრესს აახლებს და Promise-ს აბრუნებს.
function TextLearning({ words, readingPath, onSaved }) {
  const [game, setGame] = useState(null);
  const [round, setRound] = useState(0);
  const [direction, setDirection] = useState("word-to-translation");
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [refreshError, setRefreshError] = useState("");

  const { learnable, fresh, needs, learned, notLearnableCount } = useMemo(() => {
    const learnableWords = words.filter((entry) => entry.learnable);
    return {
      learnable: learnableWords,
      fresh: learnableWords.filter((entry) => !entry.status),
      needs: learnableWords.filter((entry) => entry.status === "needs"),
      learned: learnableWords.filter((entry) => entry.status === "learned"),
      notLearnableCount: words.length - learnableWords.length,
    };
  }, [words]);

  if (learnable.length === 0) {
    return (
      <section className="text-learning" aria-label="სწავლა">
        <p className="my-texts-note">ამ ტექსტის სასწავლი სიტყვები ლექსიკონში ჯერ არ არის.</p>
      </section>
    );
  }

  const isReady = learned.length === learnable.length;
  const percent = Math.round((learned.length / learnable.length) * 100);

  // თამაშის სიტყვები რაუნდის დაწყებისას ფიქსირდება: შენახვის შემდეგ პროგრესი ახლდება, მიმდინარე რაუნდი კი არ იცვლება.
  const startGame = (kind) => {
    const source = kind === "sort" ? fresh : needs;
    const size = kind === "cards" ? CARDS_ROUND_SIZE : SORT_ROUND_SIZE;
    const picked = pickRandom(source, size).map(toGameWord);
    if (!picked.length) return;
    setGame({ kind, words: picked });
    setRound((value) => value + 1);
  };

  const handleSaved = () => {
    setRefreshError("");
    onSaved().catch((err) => {
      setRefreshError(err?.message || "პროგრესის განახლება ვერ მოხერხდა");
    });
  };

  const steps = [
    {
      key: "sort",
      title: "რომელს იცნობ?",
      done: fresh.length === 0,
      text:
        fresh.length === 0
          ? "ყველა სიტყვა დახარისხებულია."
          : `ახალი სიტყვა: ${fresh.length}. მონიშნე, რომელიც უკვე იცი.`,
      actions:
        fresh.length > 0
          ? [{ kind: "sort", label: `დახარისხება (${Math.min(fresh.length, SORT_ROUND_SIZE)})` }]
          : [],
    },
    {
      key: "learn",
      title: "ისწავლე",
      done: isReady,
      text:
        needs.length > 0
          ? `სასწავლი სიტყვა: ${needs.length}. ივარჯიშე ბარათებით, შემდეგ შეამოწმე.`
          : isReady
            ? "სასწავლი სიტყვა აღარ დარჩა."
            : "ჯერ დაახარისხე ახალი სიტყვები.",
      actions:
        needs.length > 0
          ? [
              { kind: "cards", label: `ბარათები (${Math.min(needs.length, CARDS_ROUND_SIZE)})` },
              { kind: "check", label: `შემოწმება (${Math.min(needs.length, SORT_ROUND_SIZE)})` },
            ]
          : [],
    },
    {
      key: "read",
      title: "წაიკითხე ტექსტი",
      done: isReady,
      text: isReady
        ? `ყველა სიტყვა ნასწავლია. ახლა წაიკითხე ტექსტი Lumosity-ში: ${readingPath}.`
        : "როცა ყველა სიტყვა ნასწავლი იქნება, ტექსტს Lumosity-ში წაიკითხავ.",
      actions: [],
    },
  ];

  // მიმართულების არჩევანი მხოლოდ მაშინ ჩანს, როცა სათამაშო რამე არის.
  const showOptions = Boolean(game) || steps.some((step) => step.actions.length > 0);

  return (
    <section className="text-learning" aria-label="სწავლა">
      <div className="text-learning-progress">
        <div className="text-learning-progress-label">
          <strong>
            ნასწავლია {learned.length} / {learnable.length}
          </strong>
          {isReady ? <span className="my-texts-ready">მზადაა</span> : null}
        </div>
        <div
          className="my-texts-progress-bar"
          role="progressbar"
          aria-label="ნასწავლი სიტყვები"
          aria-valuemin={0}
          aria-valuemax={learnable.length}
          aria-valuenow={learned.length}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        {notLearnableCount > 0 ? (
          <p className="my-texts-muted">საკუთარი სახელები ({notLearnableCount}) სწავლასა და პროგრესში არ ითვლება.</p>
        ) : null}
        {refreshError ? <p className="my-texts-note my-texts-error">{refreshError}</p> : null}
      </div>

      <ol className="text-learning-steps">
        {steps.map((step) => (
          <li key={step.key} className={`text-learning-step${step.done ? " is-done" : ""}`}>
            <div className="text-learning-step-body">
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </div>
            {step.actions.length ? (
              <div className="text-learning-actions">
                {step.actions.map((action) => (
                  <button
                    key={action.kind}
                    type="button"
                    className={`text-learning-button${game?.kind === action.kind ? " is-active" : ""}`}
                    onClick={() => startGame(action.kind)}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ol>

      {showOptions ? (
        <div className="text-learning-options">
          <label>
            <span>მიმართულება:</span>
            <select value={direction} onChange={(event) => setDirection(event.target.value)}>
              <option value="word-to-translation">სიტყვა → თარგმანი</option>
              <option value="translation-to-word">თარგმანი → სიტყვა</option>
            </select>
          </label>
        </div>
      ) : null}

      {game ? (
        <div className="text-learning-game">
          <div className="text-learning-game-header">
            <strong>
              {GAME_TITLES[game.kind]} · {game.words.length} სიტყვა
            </strong>
            <div className="text-learning-game-tools">
              {game.kind === "cards" ? (
                <button
                  type="button"
                  className="text-learning-icon-button"
                  onClick={() => setIsSoundEnabled((value) => !value)}
                  aria-label={isSoundEnabled ? "ხმის გამორთვა" : "ხმის ჩართვა"}
                  title={isSoundEnabled ? "ხმის გამორთვა" : "ხმის ჩართვა"}
                >
                  <span aria-hidden="true">{isSoundEnabled ? "🔊" : "🔇"}</span>
                </button>
              ) : null}
              <button type="button" className="text-learning-button" onClick={() => setGame(null)}>
                დახურვა
              </button>
            </div>
          </div>
          <p className="my-texts-muted text-learning-hint">{GAME_HINTS[game.kind]}</p>
          {game.kind === "cards" ? (
            <MessyDictionary
              key={round}
              words={game.words}
              direction={direction}
              gameType="cards"
              isSoundEnabled={isSoundEnabled}
            />
          ) : (
            <AnkiLikeGame key={round} words={game.words} direction={direction} onSaved={handleSaved} />
          )}
        </div>
      ) : null}
    </section>
  );
}

export default TextLearning;

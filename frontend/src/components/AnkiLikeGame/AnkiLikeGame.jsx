import { useState, useEffect } from "react";
import { toDisplayText } from "../../utils/georgiaNormalize";
import newRequest from "../../utils/newRequest";
import "./AnkiLikeGame.scss";

// onSaved (არასავალდებულო) — წარმატებული შენახვის შემდეგ გამოიძახება, მაგ. მშობელმა პროგრესი განაახლოს.
function AnkiLikeGame({ words, direction = "translation-to-word", onSaved }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayWords, setDisplayWords] = useState([]);
  const [isGameFinished, setIsGameFinished] = useState(false);

  const [learnedWords, setLearnedWords] = useState([]);
  const [needsLearningWords, setNeedsLearningWords] = useState([]);
  const [isRevealVisible, setIsRevealVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (words && words.length > 0) {
      setDisplayWords([...words]);
      setCurrentIndex(0);
      setIsGameFinished(false);
      setLearnedWords([]);
      setNeedsLearningWords([]);
      setIsRevealVisible(false);
      setSaveError(null);
      setSaveSuccess(false);
    }
  }, [words]);

  const handleSaveResults = async () => {
    if (isSaving) return;

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const resolveWordId = (wordObj) => wordObj?.id ?? wordObj?.word_id;
      const resolveWordSource = (wordObj) => {
        // ლექსიკონის ჩანაწერი (vocabulary_words), მაგ. „ჩემი ტექსტების“ გვერდიდან.
        if (wordObj?.source === "vocabulary") return "vocabulary";
        if (wordObj?.source === "private") return "private";
        if (wordObj?.is_private === true) return "private";
        return "public";
      };

      const learnedWordsWithSource = learnedWords
        .map((w) => {
          const wordId = resolveWordId(w);
          if (wordId === undefined || wordId === null) return null;
          return {
            word_id: wordId,
            source: resolveWordSource(w),
          };
        })
        .filter(Boolean);

      const needsWordsWithSource = needsLearningWords
        .map((w) => {
          const wordId = resolveWordId(w);
          if (wordId === undefined || wordId === null) return null;
          return {
            word_id: wordId,
            source: resolveWordSource(w),
          };
        })
        .filter(Boolean);

      if (learnedWordsWithSource.length + needsWordsWithSource.length === 0) {
        setSaveError("შენახვა ვერ მოხერხდა: სიტყვების id არ მოიძებნა");
        return;
      }

      await newRequest.post("/results/word-status", {
        learned_words: learnedWordsWithSource,
        needs_learning_words: needsWordsWithSource,
      });
      console.log("Word status saved successfully");

      setSaveSuccess(true);
      if (typeof onSaved === "function") {
        onSaved({
          learned_words: learnedWordsWithSource,
          needs_learning_words: needsWordsWithSource,
        });
      }
    } catch (err) {
      setSaveError(err?.response?.data?.message || err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!words || words.length === 0) {
    return <div className="anki-like-game">No words available</div>;
  }

  const currentWord = displayWords[currentIndex] || words[0];

  const addUniqueWord = (setter, wordObj) => {
    setter((prev) => {
      const key = (item) => `${item?.id ?? item?.word_id ?? ""}__${item?.the_word || item?.word || ""}__${item?.translation || ""}`;
      const targetKey = key(wordObj);
      if (prev.some((item) => key(item) === targetKey)) {
        return prev;
      }
      return [...prev, wordObj];
    });
  };

  const goToNextWord = () => {
    if (currentIndex < displayWords.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsRevealVisible(false);
      return;
    }

    setIsGameFinished(true);
    setIsRevealVisible(false);
  };

  const handleNeedsLearning = () => {
    setSaveError(null);
    setSaveSuccess(false);
    addUniqueWord(setNeedsLearningWords, currentWord);
    goToNextWord();
  };

  const handleLearned = () => {
    setSaveError(null);
    setSaveSuccess(false);
    addUniqueWord(setLearnedWords, currentWord);
    goToNextWord();
  };

  const handleRestart = () => {
    setDisplayWords([...words]);
    setCurrentIndex(0);
    setIsGameFinished(false);
    setLearnedWords([]);
    setNeedsLearningWords([]);
    setIsRevealVisible(false);
    setSaveError(null);
    setSaveSuccess(false);
  };

  const isTranslationToWord = direction === "translation-to-word";
  const currentPromptText = isTranslationToWord
    ? currentWord.translation
    : currentWord.the_word || currentWord.word || "";
  const revealText = isTranslationToWord
    ? currentWord.the_word || currentWord.word || ""
    : currentWord.translation || "";
  const revealButtonLabel = isTranslationToWord
    ? "სიტყვის ჩვენება"
    : "თარგმანის ჩვენება";

  const formatPair = (wordObj) => {
    const wordText = wordObj?.the_word || wordObj?.word || "";
    const translationText = wordObj?.translation || "";
    return isTranslationToWord
      ? `${translationText} → ${wordText}`
      : `${wordText} → ${translationText}`;
  };

  return (
    <div className="anki-like-game">
      <div className="game-header">
        <div className="progress">
          {currentIndex + 1} / {displayWords.length || words.length}
        </div>
      </div>

      <div className="game-content">
        <div className="word-display">
          {/* <h3>{isTranslationToWord ? "თარგმნე სიტყვა:" : "მიუთითე თარგმანი:"}</h3> */}
          <p className="word">{toDisplayText(currentPromptText)}</p>
          {!isGameFinished && (
            <>
              {!isRevealVisible && (
                <button
                  type="button"
                  className="reveal-btn"
                  onClick={() => setIsRevealVisible(true)}
                >
                  {revealButtonLabel}
                </button>
              )}
              {isRevealVisible && (
                <p className="revealed-word">{toDisplayText(revealText)}</p>
              )}
            </>
          )}
          {/* {currentWord.file_path && (
            <audio controls src={currentWord.file_path} className="word-audio">
              Your browser does not support the audio element.
            </audio>
          )} */}
        </div>

        {isGameFinished ? (
          <div className="result correct">
            <div className="game-finished">
              <h3>თამაში დასრულდა!</h3>

              {isSaving && (
                <p className="saving-status">💾 ინახება...</p>
              )}
              {saveError && (
                <p className="save-error">⚠️ შენახვა ვერ მოხერხდა: {saveError}</p>
              )}
              {saveSuccess && !isSaving && !saveError && (
                <p className="save-success">✓ შენახულია</p>
              )}

              <div className="words-summary">
                <div className="learned-words">
                  <h4>ნასწავლი სიტყვები ({learnedWords.length})</h4>
                  <ul>
                    {learnedWords.map((word, index) => (
                      <li key={`learned-${index}`}>
                        {toDisplayText(formatPair(word))}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="needs-learning-words">
                  <h4>სასწავლი სიტყვები ({needsLearningWords.length})</h4>
                  <ul>
                    {needsLearningWords.map((word, index) => (
                      <li key={`needs-${index}`}>
                        {toDisplayText(formatPair(word))}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button onClick={handleRestart} className="restart-btn">
                თავიდან დაწყება
              </button>
              <button
                type="button"
                onClick={handleSaveResults}
                className="restart-btn"
                disabled={
                  isSaving || learnedWords.length + needsLearningWords.length === 0
                }
              >
                {isSaving ? "ინახება..." : "შენახვა"}
              </button>
            </div>
          </div>
        ) : (
          <div className="result correct">
            <button onClick={handleNeedsLearning} className="next-btn">
              სასწავლი
            </button>
            <button onClick={handleLearned} className="next-btn">
              ნასწავლი
            </button>
          </div>
        )}
      </div>
        <button
          type="button"
          onClick={handleSaveResults}
          className="restart-btn"
          disabled={
            isSaving || learnedWords.length + needsLearningWords.length === 0
          }
        >
          {isSaving ? "ინახება..." : "შენახვა"}
        </button>
        {saveError ? (
          <p className="save-error">შენახვა ვერ მოხერხდა: {saveError}</p>
        ) : null}
        {saveSuccess && !isSaving ? (
          <p className="save-success">შენახულია</p>
        ) : null}
    </div>
  );
}

export default AnkiLikeGame;

import { useCallback, useEffect, useState } from "react";
import newRequest from "../../utils/newRequest";
import ImportSection from "./ImportSection";
// გვერდი სიტყვების დამატების გვერდის სტილებს იყენებს (add-words-*), რომ ორივე ერთნაირად გამოიყურებოდეს.
import "../addWords/AddWords.scss";
import "./AddTexts.scss";

const LANGUAGE_OPTIONS = [
  { value: "english", label: "ინგლისური" },
  { value: "georgian", label: "ქართული" },
  { value: "tushetian", label: "თუშური" },
  { value: "other", label: "სხვა" },
];

// ლექსიკონი (vocabulary_words): ფაილის სვეტები API-ის ველების სახელებს ემთხვევა (მაგ. master_vocabulary (27).csv).
// სერვერი ერთ მოთხოვნაში მაქსიმუმ 1000 სიტყვას იღებს, ამიტომ ფაილი 1000-იან ჯგუფებად იგზავნება.
const VOCABULARY_FIELDS = [
  "word",
  "definition",
  "lemma",
  "lemma_definition",
  "part_of_speech",
  "word_form",
  "entry_type",
  "entry_subtype",
  "tags",
  "level",
  "language",
];
const VOCABULARY_ALIASES = Object.fromEntries(VOCABULARY_FIELDS.map((field) => [field, field]));
const VOCABULARY_REQUIRED = ["word", "part_of_speech", "definition"];
const VOCABULARY_BATCH_SIZE = 1000;
const VOCABULARY_MAX_ROWS = 10000;

const vocabularyPayload = (row) => ({
  language: row.resolvedLanguage,
  word: row.word,
  part_of_speech: row.part_of_speech,
  definition: row.definition,
  lemma: row.lemma,
  lemma_definition: row.lemma_definition,
  word_form: row.word_form,
  entry_type: row.entry_type,
  entry_subtype: row.entry_subtype,
  level: row.level,
  tags: row.tags,
});

// ტექსტები (texts): texts.csv-ის სახელები (text_id, parent_text_id) და API-ისაც მიიღება.
// ტექსტები ერთ მოთხოვნაში იგზავნება (მაქსიმუმ 1000), რომ მშობელი იმავე ფაილში ყოველთვის მოიძებნოს.
const TEXT_ALIASES = {
  text_id: "source_text_id",
  source_text_id: "source_text_id",
  parent_text_id: "parent_source_text_id",
  parent_source_text_id: "parent_source_text_id",
  collection: "collection",
  slug: "slug",
  title: "title",
  kind: "kind",
  category: "category",
  screen_label: "screen_label",
  screen: "screen",
  topics: "topics",
  words: "words",
  language: "language",
};
const TEXT_REQUIRED = ["source_text_id", "collection", "slug", "title", "kind"];
const TEXT_MAX_ROWS = 1000;

const checkTextRow = (row) => {
  if (!/^\d+$/.test(row.source_text_id)) return "text_id რიცხვი უნდა იყოს";
  if (row.parent_source_text_id && !/^\d+$/.test(row.parent_source_text_id)) {
    return "parent_text_id რიცხვი უნდა იყოს";
  }
  return "";
};

const textPayload = (row) => ({
  collection: row.collection,
  source_text_id: row.source_text_id,
  language: row.resolvedLanguage,
  slug: row.slug,
  title: row.title,
  kind: row.kind,
  parent_source_text_id: row.parent_source_text_id,
  category: row.category,
  screen_label: row.screen_label,
  screen: row.screen,
  topics: row.topics,
  words: row.words,
});

// ტექსტების შენახვის შემდეგ: რამდენი სიტყვა არ არის ჯერ ლექსიკონში (გაფრთხილება, ტექსტები მაინც ინახება)
// ან, თუ ყველა მოიძებნა, ამის შეტყობინება.
const renderWordCheck = (result) => {
  if (result.data?.missing_word_keys) {
    return (
      <p className="add-texts-warning">
        ტექსტების {result.data.missing_word_keys} სიტყვა შენს ლექსიკონში (vocabulary_words) ჯერ არ არის.
        ტექსტები მაინც შეინახა. მაგალითად: {result.data.missing_word_keys_sample.join(", ")}
      </p>
    );
  }
  return result.data?.word_keys ? (
    <p className="add-words-success">
      ტექსტების ყველა სიტყვა ({result.data.word_keys}) ლექსიკონშია.
    </p>
  ) : null;
};

const vocabularyHelp = (
  <>
    <strong>სავალდებულო სვეტები:</strong> word, part_of_speech, definition
    <span>
      არასავალდებულო: lemma, lemma_definition, word_form, entry_type, entry_subtype, level, tags, language.
    </span>
    <span>level: A1–C2 ან რამდენიმე დონე „ / “-ით (მაგ. A2 / B1); tags მძიმეებით.</span>
    <span>ერთი ჩანაწერი = ენა + სიტყვა + მეტყველების ნაწილი; უკვე შენახული ჩანაწერი განახლდება.</span>
  </>
);

const textsHelp = (
  <>
    <strong>სავალდებულო სვეტები:</strong> text_id, collection, slug, title, kind
    <span>
      არასავალდებულო: parent_text_id, category, screen_label, screen, topics, words, language.
    </span>
    <span>topics მძიმეებით, words კი „სიტყვა|მეტყველების_ნაწილი“ წერტილ-მძიმეებით (მაგ. sleep|noun; at|preposition).</span>
    <span>parent_text_id-ის ტექსტი იმავე ფაილში ან უკვე შენახული უნდა იყოს.</span>
    <span>ფაილის არჩევისას გვერდი შენახვამდე ამოწმებს, რომელი სიტყვები აკლია ლექსიკონს.</span>
  </>
);

// ბაზაში უკვე შენახული ჩანაწერების რაოდენობა. ვერ ჩაიტვირთა → null (არ ვაჩვენებთ).
const fetchTotal = async (path) => {
  try {
    const response = await newRequest.get(path, { params: { limit: 1 } });
    return response.data.total;
  } catch {
    return null;
  }
};

function AddTexts() {
  const [language, setLanguage] = useState("");
  const [customLanguage, setCustomLanguage] = useState("");
  const [totals, setTotals] = useState({ vocabulary: null, texts: null });
  // იზრდება ლექსიკონის ყოველი შენახვისას: ტექსტების ბარათი სიტყვების შემოწმებას თავიდან უშვებს.
  const [vocabularyVersion, setVocabularyVersion] = useState(0);

  const selectedLanguage =
    language === "other" ? customLanguage.trim().toLowerCase() : language;

  const loadTotals = useCallback(async () => {
    const [vocabulary, texts] = await Promise.all([
      fetchTotal("/vocabulary-words"),
      fetchTotal("/texts"),
    ]);
    setTotals({ vocabulary, texts });
  }, []);

  useEffect(() => {
    loadTotals();
  }, [loadTotals]);

  const handleVocabularySaved = useCallback(() => {
    loadTotals();
    setVocabularyVersion((version) => version + 1);
  }, [loadTotals]);

  return (
    <main className="add-words-page add-texts-page">
      <header className="add-words-header">
        <div>
          <span className="add-words-eyebrow">იმპორტი</span>
          <h1>ლექსიკონისა და ტექსტების დამატება</h1>
          <p>
            ჯერ ლექსიკონი ატვირთე, მერე ტექსტები: ტექსტის სიტყვები ლექსიკონში მოიძებნება.
            უკვე შენახული ჩანაწერი განახლდება, დუბლიკატი არ შეიქმნება.
          </p>
        </div>
        {totals.vocabulary !== null || totals.texts !== null ? (
          <div className="add-texts-totals">
            {totals.vocabulary !== null ? (
              <span className="add-texts-total">
                ლექსიკონი: <strong>{totals.vocabulary}</strong>
              </span>
            ) : null}
            {totals.texts !== null ? (
              <span className="add-texts-total">
                ტექსტები: <strong>{totals.texts}</strong>
              </span>
            ) : null}
          </div>
        ) : null}
      </header>

      <section className="add-words-card">
        <div className="add-words-card-heading">
          <span className="add-words-step">01</span>
          <div>
            <h2>ენა</h2>
            <p>
              ფაილის language სვეტი უპირატესია. აქ არჩეული ენა მხოლოდ იმ ჩანაწერებს მიენიჭება,
              რომლებსაც ის ფაილში არ აქვთ.
            </p>
          </div>
        </div>

        <div className="add-words-form">
          <label>
            <span>ენა</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option value="" disabled>აირჩიე ენა</option>
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          {language === "other" ? (
            <label>
              <span>ენის კოდი</span>
              <input
                value={customLanguage}
                onChange={(event) => setCustomLanguage(event.target.value)}
                placeholder="მაგ. french"
              />
            </label>
          ) : null}
        </div>
      </section>

      <ImportSection
        step="02"
        title="ლექსიკონი"
        description="ატვირთე ლექსიკონის UTF-8 CSV ან TSV ფაილი (მაგ. master_vocabulary.csv). ის 1 000-იან ჯგუფებად შეინახება."
        help={vocabularyHelp}
        aliases={VOCABULARY_ALIASES}
        requiredFields={VOCABULARY_REQUIRED}
        toPayload={vocabularyPayload}
        endpoint="/vocabulary-words/bulk"
        batchSize={VOCABULARY_BATCH_SIZE}
        maxRows={VOCABULARY_MAX_ROWS}
        countLabel="ჩანაწერის"
        language={selectedLanguage}
        onSaved={handleVocabularySaved}
      />

      <ImportSection
        step="03"
        title="ტექსტები"
        description="ატვირთე ტექსტების UTF-8 CSV ან TSV ფაილი (მაგ. texts.csv), მაქსიმუმ 1 000 ტექსტით."
        help={textsHelp}
        aliases={TEXT_ALIASES}
        requiredFields={TEXT_REQUIRED}
        checkRow={checkTextRow}
        toPayload={textPayload}
        endpoint="/texts/bulk"
        batchSize={TEXT_MAX_ROWS}
        maxRows={TEXT_MAX_ROWS}
        countLabel="ტექსტის"
        language={selectedLanguage}
        onSaved={loadTotals}
        renderExtra={renderWordCheck}
        checkEndpoint="/texts/check"
        refreshKey={vocabularyVersion}
      />
    </main>
  );
}

export default AddTexts;

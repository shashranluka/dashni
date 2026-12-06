import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import newRequest from "../../utils/newRequest";
import { parseDelimitedLine } from "../../utils/parseDelimitedLine";
// გვერდი სიტყვების დამატების გვერდის სტილებს იყენებს (add-words-*), რომ ორივე ერთნაირად გამოიყურებოდეს.
import "../addWords/AddWords.scss";
import "./AddTexts.scss";

const LANGUAGE_OPTIONS = [
  { value: "english", label: "ინგლისური" },
  { value: "georgian", label: "ქართული" },
  { value: "tushetian", label: "თუშური" },
  { value: "other", label: "სხვა" },
];

// სერვერი ერთ მოთხოვნაში მაქსიმუმ ამდენ ტექსტს იღებს (POST /texts/bulk).
const MAX_ROWS = 1000;
const PREVIEW_ROWS = 100;
const MAX_SHOWN_ERRORS = 20;

// ფაილის სვეტი → API-ის ველი. texts.csv-ის სახელები (text_id, parent_text_id) და API-ისაც მიიღება.
const COLUMN_ALIASES = {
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
const REQUIRED_FIELDS = ["source_text_id", "collection", "slug", "title", "kind"];

// ფაილს სტრიქონებად ყოფს. აბრუნებს { rows, columns }-ს ან { error }-ს (მაგ. აკლია სავალდებულო სვეტი).
// columns ფაილის ცნობილი სვეტებია ფაილის რიგით და სახელით: წინასწარი ცხრილი ზუსტად მათ აჩვენებს.
const parseTextsFile = (content) => {
  const lines = content
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) return { error: "ფაილში ჩანაწერები ვერ მოიძებნა" };

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const fieldIndexes = {};
  const columns = [];
  parseDelimitedLine(lines[0], delimiter).forEach((cell, index) => {
    const field = COLUMN_ALIASES[cell.toLowerCase()];
    if (field && fieldIndexes[field] === undefined) {
      fieldIndexes[field] = index;
      columns.push({ header: cell, field });
    }
  });
  const missing = REQUIRED_FIELDS.filter((field) => fieldIndexes[field] === undefined);
  if (missing.length) {
    return { error: `ფაილის პირველ სტრიქონს აკლია სვეტები: ${missing.join(", ")}` };
  }

  const rows = lines.slice(1).map((line, index) => {
    const cells = parseDelimitedLine(line, delimiter);
    const row = { line: index + 2 };
    for (const field of Object.values(COLUMN_ALIASES)) {
      row[field] = fieldIndexes[field] === undefined ? "" : cells[fieldIndexes[field]] || "";
    }
    return row;
  });
  return rows.length ? { rows, columns } : { error: "ფაილში სათაურის გარდა სტრიქონი არ არის" };
};

// სტრიქონის მარტივი შემოწმება გაგზავნამდე. დეტალურ შემოწმებას სერვერი აკეთებს.
const rowProblem = (row, language) => {
  const missing = REQUIRED_FIELDS.filter((field) => !row[field]);
  if (!language) missing.push("language");
  if (missing.length) return `ცარიელია: ${missing.join(", ")}`;
  if (!/^\d+$/.test(row.source_text_id)) return "text_id რიცხვი უნდა იყოს";
  if (row.parent_source_text_id && !/^\d+$/.test(row.parent_source_text_id)) {
    return "parent_text_id რიცხვი უნდა იყოს";
  }
  return "";
};

function AddTexts() {
  const [language, setLanguage] = useState("");
  const [customLanguage, setCustomLanguage] = useState("");
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [fileName, setFileName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [rowErrors, setRowErrors] = useState([]);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState(null);
  const [total, setTotal] = useState(null);
  const fileInputRef = useRef(null);

  const selectedLanguage =
    language === "other" ? customLanguage.trim().toLowerCase() : language;

  // ფაილის language სვეტი უპირატესია, ცარიელის შემთხვევაში ზემოთ არჩეული ენა გამოიყენება.
  // row.language ფაილის მნიშვნელობად რჩება (ცხრილში ის ჩანს), გასაგზავნი ენა resolvedLanguage-შია.
  const checkedRows = useMemo(
    () =>
      rows.map((row) => {
        const resolvedLanguage = row.language.toLowerCase() || selectedLanguage;
        return { ...row, resolvedLanguage, problem: rowProblem(row, resolvedLanguage) };
      }),
    [rows, selectedLanguage],
  );
  const validRows = useMemo(() => checkedRows.filter((row) => !row.problem), [checkedRows]);

  // ბაზაში უკვე შენახული ტექსტების რაოდენობა. ვერ ჩაიტვირთა → არ ვაჩვენებთ.
  const loadTotal = useCallback(async () => {
    try {
      const response = await newRequest.get("/texts", { params: { limit: 1 } });
      setTotal(response.data.total);
    } catch {
      setTotal(null);
    }
  }, []);

  useEffect(() => {
    loadTotal();
  }, [loadTotal]);

  const resetMessages = () => {
    setError("");
    setRowErrors([]);
    setNotice("");
    setResult(null);
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    resetMessages();

    try {
      const parsed = parseTextsFile(await file.text());
      setRows(parsed.rows || []);
      setColumns(parsed.columns || []);
      setFileName(file.name);
      if (parsed.error) setError(parsed.error);
    } catch {
      setRows([]);
      setColumns([]);
      setFileName("");
      setError("ფაილის წაკითხვა ვერ მოხერხდა");
    }
  };

  const handleSubmit = async () => {
    resetMessages();
    if (!validRows.length) {
      setError("შესანახად ვალიდური ტექსტები არ არის");
      return;
    }
    if (validRows.length > MAX_ROWS) {
      setError(`ერთ ფაილში მაქსიმუმ ${MAX_ROWS} ტექსტია შესაძლებელი`);
      return;
    }

    setSaving(true);
    try {
      const response = await newRequest.post("/texts/bulk", {
        rows: validRows.map((row) => ({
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
        })),
      });
      setResult(response.data);
      setNotice("ტექსტები წარმატებით შეინახა");
      loadTotal();
    } catch (err) {
      const data = err?.response?.data;
      setError(data?.message || "ტექსტების შენახვა ვერ შესრულდა");
      // სერვერის row მოთხოვნის რიგითი ნომერია (1-დან); ვაჩვენებთ ფაილის სტრიქონის ნომრით.
      if (Array.isArray(data?.errors)) {
        setRowErrors(
          data.errors.map((item) => ({
            line: validRows[item.row - 1]?.line ?? item.row,
            message: item.message,
          })),
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const clearFile = () => {
    setRows([]);
    setColumns([]);
    setFileName("");
    resetMessages();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <main className="add-words-page add-texts-page">
      <header className="add-words-header">
        <div>
          <span className="add-words-eyebrow">ტექსტები</span>
          <h1>ტექსტების დამატება</h1>
          <p>
            ატვირთე ტექსტების CSV ფაილი (მაგ. texts.csv). ტექსტი, რომელიც უკვე შენახულია, განახლდება.
          </p>
        </div>
        {total !== null ? (
          <span className="add-texts-total">
            შენახულია: <strong>{total}</strong>
          </span>
        ) : null}
      </header>

      <section className="add-words-card">
        <div className="add-words-card-heading">
          <span className="add-words-step">01</span>
          <div>
            <h2>ტექსტების ენა</h2>
            <p>ტექსტის სიტყვები ლექსიკონში ამ ენით მოიძებნება. ფაილის language სვეტი უპირატესია.</p>
          </div>
        </div>

        <div className="add-words-form">
          <label>
            <span>ენა</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              disabled={saving}
            >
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
                disabled={saving}
              />
            </label>
          ) : null}
        </div>
      </section>

      <section className="add-words-card">
        <div className="add-words-card-heading">
          <span className="add-words-step">02</span>
          <div>
            <h2>ფაილიდან დამატება</h2>
            <p>ატვირთე UTF-8 ფორმატის CSV ან TSV ფაილი, მაქსიმუმ 1 000 ტექსტით.</p>
          </div>
        </div>

        <div className="add-words-file-row">
          <label className="add-words-file-button">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,text/csv,text/tab-separated-values"
              onChange={handleFile}
              disabled={saving}
            />
            ფაილის არჩევა
          </label>
          <span>{fileName || "ფაილი არჩეული არ არის"}</span>
          {rows.length || fileName ? (
            <button type="button" className="add-words-clear" onClick={clearFile}>
              გასუფთავება
            </button>
          ) : null}
        </div>

        <div className="add-words-format">
          <strong>სავალდებულო სვეტები:</strong> text_id, collection, slug, title, kind
          <span>
            არასავალდებულო: parent_text_id, category, screen_label, screen, topics, words, language.
          </span>
          <span>topics მძიმეებით, words კი „სიტყვა|მეტყველების_ნაწილი“ წერტილ-მძიმეებით (მაგ. sleep|noun; at|preposition).</span>
          <span>parent_text_id-ის ტექსტი იმავე ფაილში ან უკვე შენახული უნდა იყოს.</span>
        </div>

        {rows.length ? (
          <>
            <div className="add-words-summary">
              <span>სულ: <strong>{rows.length}</strong></span>
              <span>ვალიდური: <strong>{validRows.length}</strong></span>
              <span>შეცდომიანი: <strong>{rows.length - validRows.length}</strong></span>
            </div>
            <div className="add-words-table-wrap add-texts-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    {columns.map((column) => (
                      <th key={column.field}>{column.header}</th>
                    ))}
                    <th>სტატუსი</th>
                  </tr>
                </thead>
                <tbody>
                  {checkedRows.slice(0, PREVIEW_ROWS).map((row) => (
                    <tr key={row.line} className={row.problem ? "is-invalid" : ""}>
                      <td>{row.line}</td>
                      {columns.map((column) => (
                        <td key={column.field} title={row[column.field]}>
                          {row[column.field] || "—"}
                        </td>
                      ))}
                      <td className="add-texts-status">{row.problem || "მზადაა"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > PREVIEW_ROWS ? <p>ნაჩვენებია პირველი {PREVIEW_ROWS} ტექსტი.</p> : null}
            </div>
            <button
              className="add-words-primary"
              type="button"
              onClick={handleSubmit}
              disabled={saving || !validRows.length}
            >
              {saving ? "ინახება..." : `${validRows.length} ტექსტის შენახვა`}
            </button>
          </>
        ) : null}
      </section>

      <div className="add-words-messages" aria-live="polite">
        {notice ? <p className="add-words-success">{notice}</p> : null}
        {error ? <p className="add-words-error">{error}</p> : null}
        {rowErrors.length ? (
          <ul className="add-texts-row-errors">
            {rowErrors.slice(0, MAX_SHOWN_ERRORS).map((item) => (
              <li key={`${item.line}-${item.message}`}>
                სტრიქონი {item.line}: {item.message}
              </li>
            ))}
            {rowErrors.length > MAX_SHOWN_ERRORS ? (
              <li>და კიდევ {rowErrors.length - MAX_SHOWN_ERRORS} შეცდომა</li>
            ) : null}
          </ul>
        ) : null}
        {result ? (
          <p className="add-words-result">
            დამატებულია: {result.inserted} · განახლებულია: {result.updated} ·
            გამოტოვებულია: {result.skipped}
          </p>
        ) : null}
        {result?.missing_word_keys ? (
          <p className="add-texts-warning">
            ტექსტების {result.missing_word_keys} სიტყვა შენს ლექსიკონში (vocabulary_words) ჯერ არ არის.
            ტექსტები მაინც შეინახა. მაგალითად: {result.missing_word_keys_sample.join(", ")}
          </p>
        ) : null}
      </div>
    </main>
  );
}

export default AddTexts;

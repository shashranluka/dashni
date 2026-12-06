import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import newRequest from "../../utils/newRequest";
import { parseImportFile } from "./importFile";

const MAX_SHOWN_ERRORS = 20;
// ენის კოდის აკრეფისას ("სხვა") შემოწმება ყოველ ასოზე რომ არ გაეშვას.
const CHECK_DELAY_MS = 400;
const EMPTY_CHECK = { status: "idle", errors: new Map(), missing: new Map(), missingTotal: 0, wordTotal: 0 };
const CHECKING = { ...EMPTY_CHECK, status: "checking" };

// ჩანაწერის მარტივი შემოწმება გაგზავნამდე. დეტალურ შემოწმებას სერვერი აკეთებს.
const rowProblem = (row, resolvedLanguage, requiredFields, checkRow) => {
  const missing = requiredFields.filter((field) => !row[field]);
  if (!resolvedLanguage) missing.push("language");
  if (missing.length) return `ცარიელია: ${missing.join(", ")}`;
  return checkRow ? checkRow(row) : "";
};

// ფაილიდან ჩანაწერების ატვირთვის ბარათი: ფაილის არჩევა, წინასწარი ცხრილი ფაილის სვეტებით და შენახვა.
// ვალიდური ჩანაწერები batchSize-იან ჯგუფებად, რიგრიგობით იგზავნება; თითო ჯგუფი სერვერზე ერთი ტრანზაქციაა.
// checkEndpoint-ის შემთხვევაში (ტექსტები) ფაილი შენახვამდე სერვერზე მოწმდება ჩაწერის გარეშე: სერვერის შეცდომიანი
// ჩანაწერები არ იგზავნება, ლექსიკონში დაუმატებელი სიტყვები კი გაფრთხილებად ჩანს. refreshKey-ის ცვლილება
// (მაგ. ლექსიკონის შენახვა) შემოწმებას თავიდან უშვებს.
// ლექსიკონისა და ტექსტების ბარათები მხოლოდ პარამეტრებით განსხვავდება (AddTexts.jsx).
function ImportSection({
  step,
  title,
  description,
  help,
  aliases,
  requiredFields,
  checkRow,
  toPayload,
  endpoint,
  batchSize,
  maxRows,
  countLabel,
  language,
  onSaved,
  renderExtra,
  checkEndpoint,
  refreshKey,
}) {
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [fileName, setFileName] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState("");
  const [rowErrors, setRowErrors] = useState([]);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState(null);
  const [checkState, setCheckState] = useState(EMPTY_CHECK);
  const fileInputRef = useRef(null);

  // ფაილის language სვეტი უპირატესია, ცარიელის შემთხვევაში ზემოთ არჩეული ენა გამოიყენება.
  // row.language ფაილის მნიშვნელობად რჩება (ცხრილში ის ჩანს), გასაგზავნი ენა resolvedLanguage-შია.
  const clientRows = useMemo(
    () =>
      rows.map((row) => {
        const resolvedLanguage = row.language.toLowerCase() || language;
        return {
          ...row,
          resolvedLanguage,
          problem: rowProblem(row, resolvedLanguage, requiredFields, checkRow),
        };
      }),
    [rows, language, requiredFields, checkRow],
  );
  const clientValidRows = useMemo(() => clientRows.filter((row) => !row.problem), [clientRows]);

  // შენახვამდე შემოწმება სერვერზე (ჩაწერის გარეშე). ძველი პასუხი (ფაილი ან ენა ამასობაში შეიცვალა) იგნორდება.
  const needsCheck = Boolean(checkEndpoint) && clientValidRows.length > 0 && clientValidRows.length <= maxRows;
  useEffect(() => {
    if (!needsCheck) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await newRequest.post(checkEndpoint, { rows: clientValidRows.map(toPayload) });
        if (cancelled) return;
        // სერვერის row მოთხოვნის რიგითი ნომერია (1-დან) → ცხრილის # ნომერი.
        const numberOf = (row) => clientValidRows[row - 1]?.number;
        setCheckState({
          status: "done",
          errors: new Map(response.data.errors.map((item) => [numberOf(item.row), item.message])),
          missing: new Map(response.data.missing_words.map((item) => [numberOf(item.row), item.keys])),
          missingTotal: response.data.missing_word_keys,
          wordTotal: response.data.word_keys,
          forRows: clientValidRows,
          forRefreshKey: refreshKey,
        });
      } catch {
        if (!cancelled) {
          setCheckState({ ...EMPTY_CHECK, status: "failed", forRows: clientValidRows, forRefreshKey: refreshKey });
        }
      }
    }, CHECK_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [needsCheck, checkEndpoint, clientValidRows, toPayload, refreshKey]);

  // შედეგი მხოლოდ იმ ჩანაწერებსა და ლექსიკონის ვერსიაზე ვრცელდება, რომლისთვისაც გაკეთდა;
  // ახალი ფაილის, ენის ან ლექსიკონის შემთხვევაში, ახალ პასუხამდე "შემოწმება მიმდინარეობს".
  let check = EMPTY_CHECK;
  if (needsCheck) {
    const isCurrent = checkState.forRows === clientValidRows && checkState.forRefreshKey === refreshKey;
    check = isCurrent ? checkState : CHECKING;
  }

  const checkedRows = useMemo(
    () =>
      clientRows.map((row) => ({
        ...row,
        problem: row.problem || check.errors.get(row.number) || "",
        missingWords: check.missing.get(row.number) || [],
      })),
    [clientRows, check],
  );
  const validRows = useMemo(() => checkedRows.filter((row) => !row.problem), [checkedRows]);
  const rowsWithMissingWords = validRows.filter((row) => row.missingWords.length).length;
  const checking = check.status === "checking";
  // შენახვამდე შემოწმების შეტყობინება; შენახვის შემდეგ მის ადგილს შენახვის შედეგი იკავებს.
  const showCheckMessage = check.status === "done" && !saving && !result;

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
      const parsed = parseImportFile(await file.text(), aliases, requiredFields);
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
      setError("შესანახად ვალიდური ჩანაწერი არ არის");
      return;
    }
    if (validRows.length > maxRows) {
      setError(`ერთ ფაილში მაქსიმუმ ${maxRows} ჩანაწერია შესაძლებელი`);
      return;
    }

    setSaving(true);
    setSavedCount(0);
    const totals = { inserted: 0, updated: 0, skipped: 0 };
    let saved = 0;
    let lastData = null;

    for (let start = 0; start < validRows.length; start += batchSize) {
      const batch = validRows.slice(start, start + batchSize);
      try {
        const response = await newRequest.post(endpoint, { rows: batch.map(toPayload) });
        totals.inserted += response.data.inserted;
        totals.updated += response.data.updated;
        totals.skipped += response.data.skipped;
        lastData = response.data;
        saved += batch.length;
        setSavedCount(saved);
      } catch (err) {
        const data = err?.response?.data;
        const message = data?.message || "შენახვა ვერ შესრულდა";
        // წინა ჯგუფები უკვე შენახულია; იგივე ფაილის ხელახლა შენახვა მათ უბრალოდ განაახლებს.
        setError(
          saved
            ? `${message}. მანამდე შენახულია ${saved} ჩანაწერი; ფაილის გასწორების შემდეგ ხელახლა შენახვა მათ განაახლებს.`
            : message,
        );
        // სერვერის row ჯგუფის შიგნით რიგითი ნომერია (1-დან); ვაჩვენებთ ცხრილის # ნომრით.
        if (Array.isArray(data?.errors)) {
          setRowErrors(
            data.errors.map((item) => ({
              number: batch[item.row - 1]?.number ?? start + item.row,
              message: item.message,
            })),
          );
        }
        break;
      }
    }

    if (saved) {
      setResult({ ...totals, data: lastData });
      if (saved === validRows.length) setNotice("წარმატებით შეინახა");
      onSaved?.();
    }
    setSaving(false);
  };

  const clearFile = () => {
    setRows([]);
    setColumns([]);
    setFileName("");
    resetMessages();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <section className="add-words-card">
      <div className="add-words-card-heading">
        <span className="add-words-step">{step}</span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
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
          <button type="button" className="add-words-clear" onClick={clearFile} disabled={saving}>
            გასუფთავება
          </button>
        ) : null}
      </div>

      <div className="add-words-format">{help}</div>

      {rows.length ? (
        <>
          <div className="add-words-summary">
            <span>სულ: <strong>{rows.length}</strong></span>
            <span>ვალიდური: <strong>{validRows.length}</strong></span>
            <span>შეცდომიანი: <strong>{rows.length - validRows.length}</strong></span>
            {checking ? <span>ბაზასთან შემოწმება...</span> : null}
            {check.status === "done" && check.missingTotal ? (
              <span>
                ლექსიკონს აკლია: <strong>{check.missingTotal}</strong> სიტყვა ({rowsWithMissingWords} ჩანაწერში)
              </span>
            ) : null}
            {check.status === "failed" ? <span>ბაზასთან შემოწმება ვერ მოხერხდა</span> : null}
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
                {checkedRows.map((row) => (
                  <tr
                    key={row.number}
                    className={row.problem ? "is-invalid" : row.missingWords.length ? "has-warning" : ""}
                  >
                    <td>{row.number}</td>
                    {columns.map((column) => (
                      <td key={column.field} title={row[column.field]}>
                        {row[column.field] || "—"}
                      </td>
                    ))}
                    <td className="add-texts-status" title={row.missingWords.join(", ")}>
                      {row.problem ||
                        (row.missingWords.length
                          ? `მზადაა · ლექსიკონს აკლია ${row.missingWords.length} სიტყვა`
                          : "მზადაა")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {showCheckMessage && check.missingTotal ? (
            <div className="add-words-messages">
              <p className="add-texts-warning">
                ლექსიკონს (vocabulary_words) ჯერ აკლია {check.missingTotal} სიტყვა {rowsWithMissingWords} ჩანაწერიდან.
                ჯერ ლექსიკონი შეინახე, ან შეინახე მაინც: სიტყვებს მოგვიანებითაც დაამატებ. რომელი სიტყვები აკლია,
                ცხრილის სტატუსზე მაუსის მიტანით ჩანს.
              </p>
            </div>
          ) : null}
          {showCheckMessage && !check.missingTotal && check.wordTotal ? (
            <div className="add-words-messages">
              <p className="add-words-success">
                ლექსიკონში მოიძებნა ყველა სიტყვა: {check.wordTotal} სიტყვა {validRows.length} ჩანაწერიდან.
              </p>
            </div>
          ) : null}
          <button
            className="add-words-primary"
            type="button"
            onClick={handleSubmit}
            disabled={saving || checking || !validRows.length}
          >
            {saving
              ? `ინახება... ${savedCount} / ${validRows.length}`
              : `${validRows.length} ${countLabel} შენახვა${check.missingTotal ? " მაინც" : ""}`}
          </button>
        </>
      ) : null}

      <div className="add-words-messages" aria-live="polite">
        {notice ? <p className="add-words-success">{notice}</p> : null}
        {error ? <p className="add-words-error">{error}</p> : null}
        {rowErrors.length ? (
          <ul className="add-texts-row-errors">
            {rowErrors.slice(0, MAX_SHOWN_ERRORS).map((item) => (
              <li key={`${item.number}-${item.message}`}>
                ჩანაწერი #{item.number}: {item.message}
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
        {result && renderExtra ? renderExtra(result) : null}
      </div>
    </section>
  );
}

ImportSection.propTypes = {
  step: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  help: PropTypes.node.isRequired,
  aliases: PropTypes.objectOf(PropTypes.string).isRequired,
  requiredFields: PropTypes.arrayOf(PropTypes.string).isRequired,
  checkRow: PropTypes.func,
  toPayload: PropTypes.func.isRequired,
  endpoint: PropTypes.string.isRequired,
  batchSize: PropTypes.number.isRequired,
  maxRows: PropTypes.number.isRequired,
  countLabel: PropTypes.string.isRequired,
  language: PropTypes.string.isRequired,
  onSaved: PropTypes.func,
  renderExtra: PropTypes.func,
  checkEndpoint: PropTypes.string,
  refreshKey: PropTypes.number,
};

export default ImportSection;

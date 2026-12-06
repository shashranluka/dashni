import { useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import newRequest from "../../utils/newRequest";
import { parseImportFile } from "./importFile";

const MAX_SHOWN_ERRORS = 20;

// ჩანაწერის მარტივი შემოწმება გაგზავნამდე. დეტალურ შემოწმებას სერვერი აკეთებს.
const rowProblem = (row, resolvedLanguage, requiredFields, checkRow) => {
  const missing = requiredFields.filter((field) => !row[field]);
  if (!resolvedLanguage) missing.push("language");
  if (missing.length) return `ცარიელია: ${missing.join(", ")}`;
  return checkRow ? checkRow(row) : "";
};

// ფაილიდან ჩანაწერების ატვირთვის ბარათი: ფაილის არჩევა, წინასწარი ცხრილი ფაილის სვეტებით და შენახვა.
// ვალიდური ჩანაწერები batchSize-იან ჯგუფებად, რიგრიგობით იგზავნება; თითო ჯგუფი სერვერზე ერთი ტრანზაქციაა.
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
  const fileInputRef = useRef(null);

  // ფაილის language სვეტი უპირატესია, ცარიელის შემთხვევაში ზემოთ არჩეული ენა გამოიყენება.
  // row.language ფაილის მნიშვნელობად რჩება (ცხრილში ის ჩანს), გასაგზავნი ენა resolvedLanguage-შია.
  const checkedRows = useMemo(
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
  const validRows = useMemo(() => checkedRows.filter((row) => !row.problem), [checkedRows]);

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
                  <tr key={row.number} className={row.problem ? "is-invalid" : ""}>
                    <td>{row.number}</td>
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
          </div>
          <button
            className="add-words-primary"
            type="button"
            onClick={handleSubmit}
            disabled={saving || !validRows.length}
          >
            {saving
              ? `ინახება... ${savedCount} / ${validRows.length}`
              : `${validRows.length} ${countLabel} შენახვა`}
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
};

export default ImportSection;

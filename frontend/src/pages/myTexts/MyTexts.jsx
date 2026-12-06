import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import newRequest from "../../utils/newRequest";
import TextLearning from "./TextLearning";
// გვერდი სიტყვების დამატების გვერდის საერთო სტილებს იყენებს (add-words-*): სათაური, ბარათი, ცხრილი.
import "../addWords/AddWords.scss";
import "./MyTexts.scss";

// სერვერი ერთ მოთხოვნაში მაქსიმუმ 1000 ტექსტს აბრუნებს.
const TEXTS_PAGE_SIZE = 1000;
// ვიწრო ეკრანზე სია სიტყვების თავზეა, ამიტომ ტექსტის არჩევისას გვერდი სიტყვებამდე ჩადის.
const NARROW_SCREEN_QUERY = "(max-width: 760px)";

// ყველა ტექსტი, გვერდ-გვერდ. სიისთვის სიტყვების მასივი არ ინახება, მხოლოდ მათი რაოდენობა.
const fetchAllTexts = async () => {
  const texts = [];
  let total = Infinity;
  while (texts.length < total) {
    const { data } = await newRequest.get("/texts", {
      params: { limit: TEXTS_PAGE_SIZE, offset: texts.length },
    });
    total = data.total;
    if (!data.rows.length) break;
    texts.push(...data.rows.map(({ words, ...text }) => ({ ...text, word_count: words.length })));
  }
  return texts;
};

// კოდი წასაკითხად: "across_the_lifespan" → "across the lifespan".
const codeLabel = (code) => (code || "").replace(/_/g, " ");

// „მზადაა“ — ტექსტის ყველა სასწავლი ჩანაწერი ნასწავლია; „დაწყებული“ — ნაწილი ნასწავლია.
const isTextReady = (text) => text.learnable_count > 0 && text.learned_count === text.learnable_count;
const isTextStarted = (text) => text.learned_count > 0 && !isTextReady(text);

const PROGRESS_FILTERS = [
  { value: "all", label: "ყველა", test: () => true },
  { value: "started", label: "დაწყებული", test: isTextStarted },
  { value: "ready", label: "მზადაა", test: isTextReady },
];

const STATUS_LABELS = {
  learned: "ნასწავლი",
  needs: "სასწავლი",
};

// ლექსიკონის ჩანაწერის ტიპი ნიშნად; ჩვეულებრივ ლექსიკას (general_vocabulary) ნიშანი არ სჭირდება.
const entryTypeLabel = (entry) => {
  if (!entry.entry_type || entry.entry_type === "general_vocabulary") return null;
  return [entry.entry_type, entry.entry_subtype].filter(Boolean).map(codeLabel).join(" · ");
};

function MyTexts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("text");

  const [texts, setTexts] = useState([]);
  const [textsLoading, setTextsLoading] = useState(true);
  const [textsError, setTextsError] = useState("");
  const [search, setSearch] = useState("");
  const [progressFilter, setProgressFilter] = useState("all");

  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const wordsRef = useRef(null);
  // ვიწრო ეკრანზე ახლად არჩეული ტექსტის სიტყვებამდე გადახვევა ჩატვირთვის შემდეგ უნდა მოხდეს.
  const scrollToWordsRef = useRef(false);
  // შენახვის შემდეგ განახლების მოთხოვნები: ძველი (გვიან დაბრუნებული) პასუხი ახალს არ გადაფარავს.
  const refreshSeqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetchAllTexts()
      .then((rows) => {
        if (!cancelled) setTexts(rows);
      })
      .catch((err) => {
        if (!cancelled) setTextsError(err?.response?.data?.message || "ტექსტების წამოღება ვერ შესრულდა");
      })
      .finally(() => {
        if (!cancelled) setTextsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // არჩეული ტექსტის სიტყვები. სხვა ტექსტზე გადასვლისას ძველი პასუხი უგულებელყოფილია.
  useEffect(() => {
    setDetails(null);
    setDetailsError("");
    if (!selectedId) {
      setDetailsLoading(false);
      return undefined;
    }

    let cancelled = false;
    setDetailsLoading(true);
    newRequest
      .get(`/texts/${encodeURIComponent(selectedId)}/words`)
      .then(({ data }) => {
        if (!cancelled) setDetails(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailsError(err?.response?.data?.message || "ტექსტის სიტყვების წამოღება ვერ შესრულდა");
        }
      })
      .finally(() => {
        if (!cancelled) setDetailsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  // ჩატვირთვამდე ბარათი მოკლეა და გადახვევა ბოლომდე ვერ მივა, ამიტომ სიტყვების (ან შეცდომის) მოსვლას ველოდებით.
  useEffect(() => {
    if (!scrollToWordsRef.current || detailsLoading) return;
    scrollToWordsRef.current = false;
    wordsRef.current?.scrollIntoView({ block: "start" });
  }, [details, detailsError, detailsLoading]);

  // სტატუსის შენახვის შემდეგ: არჩეული ტექსტის სიტყვები და სიის პროგრესი თავიდან
  // (ერთი ჩანაწერი ბევრ ტექსტშია, ამიტომ სხვა ტექსტების პროგრესიც იცვლება).
  const refreshProgress = useCallback(async (textId) => {
    refreshSeqRef.current += 1;
    const seq = refreshSeqRef.current;
    const [detailsResult, textsResult] = await Promise.allSettled([
      newRequest.get(`/texts/${encodeURIComponent(textId)}/words`),
      fetchAllTexts(),
    ]);
    if (seq !== refreshSeqRef.current) return;
    if (detailsResult.status === "fulfilled") {
      const { data } = detailsResult.value;
      // სხვა ტექსტზე გადასვლის შემდეგ მოსული პასუხი უგულებელყოფილია.
      setDetails((prev) => (prev?.text?.id === data.text.id ? data : prev));
    }
    if (textsResult.status === "fulfilled") setTexts(textsResult.value);
    if (detailsResult.status === "rejected" || textsResult.status === "rejected") {
      throw new Error("სტატუსი შენახულია, მაგრამ პროგრესის განახლება ვერ მოხერხდა. განაახლე გვერდი.");
    }
  }, []);

  const filterCounts = useMemo(
    () => Object.fromEntries(PROGRESS_FILTERS.map((filter) => [filter.value, texts.filter(filter.test).length])),
    [texts],
  );

  // სია კატეგორიებად (კოლექციის ფარგლებში), ძიებით სათაურსა და ეკრანის სახელში, პროგრესის ფილტრით.
  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const progressTest = PROGRESS_FILTERS.find((filter) => filter.value === progressFilter).test;
    const collections = new Set(texts.map((text) => text.collection));
    const byGroup = new Map();
    for (const text of texts) {
      if (!progressTest(text)) continue;
      if (query && !`${text.title} ${text.screen_label ?? ""}`.toLowerCase().includes(query)) continue;
      const key = `${text.collection}/${text.category ?? ""}`;
      if (!byGroup.has(key)) {
        const label = text.category ? codeLabel(text.category) : "კატეგორიის გარეშე";
        byGroup.set(key, {
          key,
          label: collections.size > 1 ? `${label} · ${text.collection}` : label,
          texts: [],
        });
      }
      byGroup.get(key).texts.push(text);
    }
    return [...byGroup.values()];
  }, [texts, search, progressFilter]);

  const handleSelect = (id) => {
    const isNarrow = window.matchMedia(NARROW_SCREEN_QUERY).matches;
    // უკვე არჩეული ტექსტი: ხელახლა არ იტვირთება და ისტორიაში ახალი ჩანაწერი არ ემატება.
    if (String(id) === selectedId) {
      if (isNarrow) wordsRef.current?.scrollIntoView({ block: "start" });
      return;
    }
    scrollToWordsRef.current = isNarrow;
    setSearchParams({ text: String(id) });
  };

  const text = details?.text;
  const missingCount = details?.missing_keys?.length ?? 0;

  return (
    <main className="add-words-page my-texts-page">
      <header className="add-words-header">
        <div>
          <span className="add-words-eyebrow">ტექსტები</span>
          <h1>ჩემი ტექსტები</h1>
          <p>აირჩიე ტექსტი, ისწავლე მისი სიტყვები თამაშით და მერე წაიკითხე ტექსტი.</p>
        </div>
        <Link className="add-words-link" to="/add-texts">
          ტექსტების დამატება
        </Link>
      </header>

      <div className="my-texts-layout">
        <section className="add-words-card my-texts-list-card" aria-label="ტექსტების სია">
          <input
            type="search"
            className="my-texts-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ძიება სათაურით"
            aria-label="ტექსტის ძიება სათაურით"
          />

          <div className="my-texts-filters" role="group" aria-label="პროგრესის ფილტრი">
            {PROGRESS_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={progressFilter === filter.value ? "is-active" : ""}
                aria-pressed={progressFilter === filter.value}
                onClick={() => setProgressFilter(filter.value)}
              >
                {filter.label} <span>{filterCounts[filter.value]}</span>
              </button>
            ))}
          </div>

          {textsLoading ? <p className="my-texts-note">ტექსტები იტვირთება…</p> : null}
          {textsError ? <p className="my-texts-note my-texts-error">{textsError}</p> : null}
          {!textsLoading && !textsError && texts.length === 0 ? (
            <p className="my-texts-note">
              ტექსტები ჯერ არ გაქვს. დაამატე გვერდზე <Link to="/add-texts">ტექსტების დამატება</Link>.
            </p>
          ) : null}
          {!textsLoading && texts.length > 0 && groups.length === 0 ? (
            <p className="my-texts-note">ამ ძიებით ან ფილტრით ტექსტი ვერ მოიძებნა.</p>
          ) : null}

          <div className="my-texts-groups">
            {groups.map((group) => (
              <div key={group.key} className="my-texts-group">
                <h2>
                  {group.label} <span>({group.texts.length})</span>
                </h2>
                <ul>
                  {group.texts.map((item) => {
                    const isSelected = String(item.id) === selectedId;
                    const isReady = isTextReady(item);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`my-texts-item${isSelected ? " is-selected" : ""}${item.parent_source_text_id ? " is-child" : ""}`}
                          aria-current={isSelected ? "true" : undefined}
                          onClick={() => handleSelect(item.id)}
                        >
                          <span className="my-texts-item-title">{item.title}</span>
                          <span className="my-texts-item-meta">
                            {item.kind !== "card" ? <span className="my-texts-kind">{item.kind}</span> : null}
                            {isReady ? <span className="my-texts-ready">მზადაა</span> : null}
                            {item.learnable_count > 0
                              ? `ნასწავლია ${item.learned_count} / ${item.learnable_count}`
                              : `${item.word_count} სიტყვა`}
                          </span>
                          {item.learnable_count > 0 ? (
                            <span className="my-texts-progress-bar" aria-hidden="true">
                              <span style={{ width: `${Math.round((item.learned_count / item.learnable_count) * 100)}%` }} />
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="add-words-card my-texts-words-card" ref={wordsRef} aria-live="polite">
          {!selectedId ? <p className="my-texts-note">აირჩიე ტექსტი სიიდან.</p> : null}
          {detailsLoading ? <p className="my-texts-note">სიტყვები იტვირთება…</p> : null}
          {detailsError ? <p className="my-texts-note my-texts-error">{detailsError}</p> : null}

          {text ? (
            <>
              <div className="my-texts-words-heading">
                <h2>{text.title}</h2>
                <p>
                  {[codeLabel(text.category), text.screen_label, text.kind !== "card" ? text.kind : null, text.language]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              {missingCount === 0 ? (
                <p className="my-texts-summary is-complete">
                  ტექსტის ყველა სიტყვა ლექსიკონშია ({details.word_keys}).
                </p>
              ) : (
                <div className="my-texts-summary is-incomplete">
                  <p>
                    ტექსტში {details.word_keys} სიტყვაა, ლექსიკონში მოიძებნა {details.found}. აკლია {missingCount}:
                  </p>
                  <p className="my-texts-missing">{details.missing_keys.join("; ")}</p>
                  <p>
                    დაამატე ისინი ლექსიკონში გვერდზე <Link to="/add-texts">ტექსტების დამატება</Link>.
                  </p>
                </div>
              )}

              <TextLearning
                key={text.id}
                words={details.words}
                readingPath={[codeLabel(text.category), text.title].filter(Boolean).join(" › ")}
                onSaved={() => refreshProgress(text.id)}
              />

              {details.words.length ? (
                <div className="add-words-table-wrap my-texts-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>სიტყვა</th>
                        <th>მეტყველების ნაწილი</th>
                        <th>დონე</th>
                        <th>სტატუსი</th>
                        <th>განმარტება</th>
                        <th>საწყისი ფორმა</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.words.map((entry) => {
                        const typeLabel = entryTypeLabel(entry);
                        const showLemma = entry.lemma && entry.lemma !== entry.word;
                        return (
                          <tr key={entry.id}>
                            <td className="my-texts-cell-word">
                              <strong>{entry.word}</strong>
                              {typeLabel ? <span className="my-texts-tag">{typeLabel}</span> : null}
                            </td>
                            <td className="my-texts-cell-pos">
                              {entry.part_of_speech}
                              {entry.word_form ? (
                                <span className="my-texts-muted"> · {codeLabel(entry.word_form)}</span>
                              ) : null}
                            </td>
                            <td className="my-texts-cell-level">{entry.level || "—"}</td>
                            <td className="my-texts-cell-status">
                              {entry.learnable ? (
                                <span className={`my-texts-status is-${entry.status ?? "new"}`}>
                                  {STATUS_LABELS[entry.status] ?? "ახალი"}
                                </span>
                              ) : (
                                <span className="my-texts-muted" title="საკუთარი სახელი არ ისწავლება">
                                  —
                                </span>
                              )}
                            </td>
                            <td className="my-texts-cell-definition">{entry.definition}</td>
                            <td
                              className={`my-texts-cell-lemma${showLemma ? "" : " is-empty"}`}
                              data-label="საწყისი ფორმა"
                            >
                              {showLemma ? (
                                <>
                                  <strong>{entry.lemma}</strong>
                                  {entry.lemma_definition ? ` — ${entry.lemma_definition}` : null}
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </>
          ) : null}
        </section>
      </div>
    </main>
  );
}

export default MyTexts;

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import newRequest from "../../utils/newRequest";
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

  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const wordsRef = useRef(null);
  // ვიწრო ეკრანზე ახლად არჩეული ტექსტის სიტყვებამდე გადახვევა ჩატვირთვის შემდეგ უნდა მოხდეს.
  const scrollToWordsRef = useRef(false);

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

  // სია კატეგორიებად (კოლექციის ფარგლებში), ძიებით სათაურსა და ეკრანის სახელში.
  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const collections = new Set(texts.map((text) => text.collection));
    const byGroup = new Map();
    for (const text of texts) {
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
  }, [texts, search]);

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
          <p>აირჩიე ტექსტი და ნახე მისი სიტყვები შენი ლექსიკონიდან: განმარტება, დონე და საწყისი ფორმა.</p>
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

          {textsLoading ? <p className="my-texts-note">ტექსტები იტვირთება…</p> : null}
          {textsError ? <p className="my-texts-note my-texts-error">{textsError}</p> : null}
          {!textsLoading && !textsError && texts.length === 0 ? (
            <p className="my-texts-note">
              ტექსტები ჯერ არ გაქვს. დაამატე გვერდზე <Link to="/add-texts">ტექსტების დამატება</Link>.
            </p>
          ) : null}
          {!textsLoading && texts.length > 0 && groups.length === 0 ? (
            <p className="my-texts-note">ამ ძიებით ტექსტი ვერ მოიძებნა.</p>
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
                            {item.word_count} სიტყვა
                          </span>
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

              {details.words.length ? (
                <div className="add-words-table-wrap my-texts-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>სიტყვა</th>
                        <th>მეტყველების ნაწილი</th>
                        <th>დონე</th>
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

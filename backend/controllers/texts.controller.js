import { pool } from "../server.js";

// ველების მაქსიმალური სიგრძე ემთხვევა მიგრაციის სვეტებს (20261205_create_texts_table.sql).
const MAX_LENGTHS = {
  collection: 50,
  slug: 100,
  kind: 30,
  category: 50,
  screen_label: 50,
};
// TEXT სვეტების გონივრული ზღვარი, რომ შემთხვევით უზარმაზარი მნიშვნელობა არ ჩაიწეროს.
const MAX_TITLE_LENGTH = 500;
const MAX_SCREEN_LENGTH = 500;
const MAX_TOPIC_LENGTH = 100;
const MAX_WORD_LENGTH = 200;
const MAX_POS_LENGTH = 30;

// კოლექცია და ენა: პატარა ლათინური ასოები, ციფრები, "_" და "-", იწყება ასოთი (მაგ. lumosity, english).
const COLLECTION_PATTERN = /^[a-z][a-z0-9_-]*$/;
const LANGUAGE_PATTERN = /^[a-z][a-z0-9_-]{1,49}$/;
// slug: პატარა ლათინური ასოები, ციფრები, "_" და "-" (მაგ. your_brain_at_25).
const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;
// კოდი: პატარა ლათინური ასოები, ციფრები და "_", იწყება ასოთი (მაგ. card, rsc, noun).
const CODE_PATTERN = /^[a-z][a-z0-9_]*$/;

const MAX_BULK_ROWS = 1000;
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 1000;
const MAX_INT = 2147483647;
// პასუხში ლექსიკონში ვერნაპოვნი სიტყვების მაქსიმუმ ამდენი მაგალითი ბრუნდება.
const MISSING_SAMPLE_SIZE = 20;

// პასუხებში დაბრუნებული სვეტები.
const COLUMNS = `id, user_id, collection, source_text_id, language, slug, title, kind, parent_source_text_id,
  category, screen_label, screen, topics, words, created_at, updated_at`;

// ჩაწერს ახალ ტექსტს ან, თუ იგივე კოლექცია + source_text_id უკვე არსებობს, დანარჩენ ველებს განაახლებს.
// (xmax = 0) ნიშნავს, რომ სტრიქონი ახალი ჩაიწერა და არა განახლდა.
const UPSERT_SQL = `INSERT INTO texts
    (user_id, collection, source_text_id, language, slug, title, kind, parent_source_text_id,
     category, screen_label, screen, topics, words)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
  ON CONFLICT (user_id, collection, source_text_id)
  DO UPDATE SET
    language = EXCLUDED.language,
    slug = EXCLUDED.slug,
    title = EXCLUDED.title,
    kind = EXCLUDED.kind,
    parent_source_text_id = EXCLUDED.parent_source_text_id,
    category = EXCLUDED.category,
    screen_label = EXCLUDED.screen_label,
    screen = EXCLUDED.screen,
    topics = EXCLUDED.topics,
    words = EXCLUDED.words,
    updated_at = CURRENT_TIMESTAMP
  RETURNING (xmax = 0) AS inserted`;

// ტექსტების სიტყვებიდან ის (ენა, სიტყვა, POS), რომლებიც მომხმარებლის vocabulary_words-ში არ არის.
const MISSING_WORDS_SQL = `SELECT r.language, r.word, r.part_of_speech
  FROM unnest($2::text[], $3::text[], $4::text[]) AS r(language, word, part_of_speech)
  WHERE NOT EXISTS (
    SELECT 1 FROM vocabulary_words v
    WHERE v.user_id = $1 AND v.language = r.language
      AND v.word = r.word AND v.part_of_speech = r.part_of_speech
  )
  ORDER BY r.language, r.word, r.part_of_speech`;

// იგივე, ოღონდ თითო ტექსტისთვის: row_number მოთხოვნის რიგითი ნომერია (POST /texts/check).
const MISSING_WORDS_BY_ROW_SQL = `SELECT r.row_number, r.word, r.part_of_speech
  FROM unnest($2::int[], $3::text[], $4::text[], $5::text[]) AS r(row_number, language, word, part_of_speech)
  WHERE NOT EXISTS (
    SELECT 1 FROM vocabulary_words v
    WHERE v.user_id = $1 AND v.language = r.language
      AND v.word = r.word AND v.part_of_speech = r.part_of_speech
  )
  ORDER BY r.row_number, r.word, r.part_of_speech`;

// საკუთარი სახელები (მაგ. მკვლევრის ან თამაშის სახელი) სიაში ჩანს, მაგრამ არ ისწავლება და პროგრესში არ ითვლება.
const NOT_LEARNABLE_ENTRY_TYPE = "proper_name";

// ერთი ტექსტის სიტყვები ლექსიკონიდან (GET /texts/:id/words): ტექსტის ყოველი გასაღები "word|POS"
// ავტორის vocabulary_words-ში იძებნება იმავე ენით. ვერნაპოვნ გასაღებს v.id NULL აქვს.
// status — ავტორის სწავლის სტატუსი ამ ჩანაწერზე (user_word_status, source = 'vocabulary') ან NULL.
// გასაღებში "|" ზუსტად ერთხელაა (parseWordKey), ამიტომ split_part უსაფრთხოა.
const TEXT_WORDS_SQL = `SELECT k.key, v.id, v.word, v.part_of_speech, v.definition, v.lemma, v.lemma_definition,
    v.word_form, v.entry_type, v.entry_subtype, v.level, s.status
  FROM texts t
  CROSS JOIN LATERAL unnest(t.words) AS k(key)
  LEFT JOIN vocabulary_words v
    ON v.user_id = t.user_id AND v.language = t.language
   AND v.word = split_part(k.key, '|', 1) AND v.part_of_speech = split_part(k.key, '|', 2)
  LEFT JOIN user_word_status s
    ON s.user_id = t.user_id AND s.source = 'vocabulary' AND s.word_id = v.id
  WHERE t.id = $1 AND t.user_id = $2
  ORDER BY lower(split_part(k.key, '|', 1)), split_part(k.key, '|', 1), split_part(k.key, '|', 2)`;

// ტექსტების სია სწავლის პროგრესით (GET /texts): learnable_count — ლექსიკონში ნაპოვნი სასწავლი ჩანაწერები
// (საკუთარი სახელების გარეშე), learned_count — მათგან ნასწავლი. $4 — NOT_LEARNABLE_ENTRY_TYPE.
const LIST_TEXTS_SQL = `SELECT ${COLUMNS}, progress.learnable_count, progress.learned_count
  FROM texts t
  CROSS JOIN LATERAL (
    SELECT COUNT(v.id)::int AS learnable_count,
           COUNT(v.id) FILTER (WHERE s.status = 'learned')::int AS learned_count
    FROM unnest(t.words) AS k(key)
    JOIN vocabulary_words v
      ON v.user_id = t.user_id AND v.language = t.language
     AND v.word = split_part(k.key, '|', 1) AND v.part_of_speech = split_part(k.key, '|', 2)
    LEFT JOIN user_word_status s
      ON s.user_id = t.user_id AND s.source = 'vocabulary' AND s.word_id = v.id
    WHERE v.entry_type IS DISTINCT FROM $4
  ) AS progress
  WHERE t.user_id = $1
  ORDER BY t.collection, t.source_text_id
  LIMIT $2 OFFSET $3`;

const toText = (value) => (value ?? "").toString().trim();
// ცარიელი არასავალდებულო ველი ბაზაში NULL-ად ინახება.
const toOptional = (value) => toText(value) || null;

// სია მასივიდან ან გამყოფით დაყოფილი სტრიქონიდან: ელემენტები გასუფთავებული, ცარიელი და განმეორებული გარეშე.
const toList = (value, separator) => {
  const values = Array.isArray(value) ? value : toText(value).split(separator);
  return [...new Set(values.map((item) => toText(item)).filter(Boolean))];
};

// დადებითი მთელი რიცხვი INTEGER-ის ფარგლებში (რიცხვი ან ციფრების სტრიქონი), სხვა შემთხვევაში null.
const toPositiveInt = (value) => {
  const text = toText(value);
  if (!/^\d{1,10}$/.test(text)) return null;
  const number = Number(text);
  return number > 0 && number <= MAX_INT ? number : null;
};

// სიტყვის გასაღები "word|part_of_speech" → { word, part_of_speech } ან null, თუ ფორმატი არასწორია.
const parseWordKey = (key) => {
  const parts = key.split("|");
  if (parts.length !== 2) return null;
  const word = parts[0].trim();
  const partOfSpeech = parts[1].trim();
  if (!word || word.length > MAX_WORD_LENGTH) return null;
  if (partOfSpeech.length > MAX_POS_LENGTH || !CODE_PATTERN.test(partOfSpeech)) return null;
  return { word, part_of_speech: partOfSpeech };
};

// ამოწმებს და ასუფთავებს ერთ ტექსტს. აბრუნებს { text }-ს ან { errors }-ს (შეცდომების სია).
const normalizeText = (body) => {
  const errors = [];
  const parentValue = toText(body?.parent_source_text_id);
  const wordKeys = toList(body?.words, ";");
  const words = [];
  const badWordKeys = [];
  for (const key of wordKeys) {
    const parsed = parseWordKey(key);
    if (parsed) words.push(`${parsed.word}|${parsed.part_of_speech}`);
    else badWordKeys.push(key);
  }

  const text = {
    collection: toText(body?.collection).toLowerCase(),
    source_text_id: toPositiveInt(body?.source_text_id),
    language: toText(body?.language).toLowerCase(),
    slug: toText(body?.slug),
    title: toText(body?.title),
    kind: toText(body?.kind),
    parent_source_text_id: parentValue ? toPositiveInt(parentValue) : null,
    category: toOptional(body?.category),
    screen_label: toOptional(body?.screen_label),
    screen: toOptional(body?.screen),
    topics: toList(body?.topics, ","),
    words: [...new Set(words)],
  };

  if (!text.collection || text.collection.length > MAX_LENGTHS.collection || !COLLECTION_PATTERN.test(text.collection)) {
    errors.push(`collection უნდა იყოს ლათინური კოდი, მაქსიმუმ ${MAX_LENGTHS.collection} სიმბოლო (მაგ. lumosity)`);
  }
  if (!text.source_text_id) errors.push("source_text_id უნდა იყოს დადებითი მთელი რიცხვი");
  if (!LANGUAGE_PATTERN.test(text.language)) {
    errors.push("language უნდა იყოს 2-50 სიმბოლოიანი ლათინური კოდი (მაგ. english)");
  }
  if (!text.slug || text.slug.length > MAX_LENGTHS.slug || !SLUG_PATTERN.test(text.slug)) {
    errors.push(`slug უნდა შედგებოდეს პატარა ლათინური ასოებისგან, ციფრებისგან, "_"-სა და "-"-ისგან, მაქსიმუმ ${MAX_LENGTHS.slug} სიმბოლო`);
  }
  if (!text.title) errors.push("title სავალდებულოა");
  else if (text.title.length > MAX_TITLE_LENGTH) errors.push(`title მაქსიმუმ ${MAX_TITLE_LENGTH} სიმბოლოა`);
  if (!text.kind || text.kind.length > MAX_LENGTHS.kind || !CODE_PATTERN.test(text.kind)) {
    errors.push(`kind უნდა იყოს კოდი: პატარა ლათინური ასოები, ციფრები და "_", მაქსიმუმ ${MAX_LENGTHS.kind} სიმბოლო (მაგ. card)`);
  }
  if (parentValue && !text.parent_source_text_id) {
    errors.push("parent_source_text_id უნდა იყოს დადებითი მთელი რიცხვი ან ცარიელი");
  } else if (text.parent_source_text_id && text.parent_source_text_id === text.source_text_id) {
    errors.push("ტექსტი საკუთარი თავის მშობელი ვერ იქნება");
  }
  for (const field of ["category", "screen_label"]) {
    if (text[field] && text[field].length > MAX_LENGTHS[field]) {
      errors.push(`${field} მაქსიმუმ ${MAX_LENGTHS[field]} სიმბოლოა`);
    }
  }
  if (text.screen && text.screen.length > MAX_SCREEN_LENGTH) errors.push(`screen მაქსიმუმ ${MAX_SCREEN_LENGTH} სიმბოლოა`);
  if (text.topics.some((topic) => topic.length > MAX_TOPIC_LENGTH)) {
    errors.push(`თითოეული topic მაქსიმუმ ${MAX_TOPIC_LENGTH} სიმბოლოა`);
  }
  if (badWordKeys.length) {
    const sample = badWordKeys.slice(0, 3).map((key) => `"${key}"`).join(", ");
    errors.push(`words-ის ელემენტი უნდა იყოს "სიტყვა|მეტყველების_ნაწილი" (არასწორი: ${sample})`);
  }

  return errors.length ? { errors } : { text };
};

// ტექსტის ველები UPSERT_SQL-ის $2–$13 პარამეტრების რიგით.
const textValues = (text) => [
  text.collection,
  text.source_text_id,
  text.language,
  text.slug,
  text.title,
  text.kind,
  text.parent_source_text_id,
  text.category,
  text.screen_label,
  text.screen,
  text.topics,
  text.words,
];

const textKey = (collection, sourceTextId) => JSON.stringify([collection, sourceTextId]);

// მოთხოვნის rows-ის ფორმის შემოწმება (/bulk და /check). აბრუნებს შეცდომის ტექსტს ან null-ს.
const rowsBodyError = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return "rows უნდა იყოს არაცარიელი მასივი";
  if (rows.length > MAX_BULK_ROWS) return `ერთ ჯერზე მაქსიმუმ ${MAX_BULK_ROWS} ტექსტის დამატებაა შესაძლებელი`;
  return null;
};

// entries: [{ text, row }]. მშობელი, რომელიც requestKeys-ში (მოთხოვნის ტექსტებში) არ არის, ბაზაში უნდა არსებობდეს
// (იმავე მომხმარებელთან და კოლექციაში). აბრუნებს შეცდომებს [{ row, message }] იმ ტექსტებისთვის, რომელთა მშობელი ვერ მოიძებნა.
const findMissingParents = async (db, userId, entries, requestKeys) => {
  const externalParents = entries.filter(
    ({ text }) => text.parent_source_text_id && !requestKeys.has(textKey(text.collection, text.parent_source_text_id)),
  );
  if (!externalParents.length) return [];

  const existing = await db.query(
    `SELECT collection, source_text_id FROM texts
     WHERE user_id = $1 AND collection = ANY($2::text[]) AND source_text_id = ANY($3::int[])`,
    [
      userId,
      [...new Set(externalParents.map(({ text }) => text.collection))],
      [...new Set(externalParents.map(({ text }) => text.parent_source_text_id))],
    ],
  );
  const existingKeys = new Set(existing.rows.map((row) => textKey(row.collection, row.source_text_id)));
  return externalParents
    .filter(({ text }) => !existingKeys.has(textKey(text.collection, text.parent_source_text_id)))
    .map(({ text, row }) => ({
      row,
      message: `მშობელი ტექსტი ${text.collection}/${text.parent_source_text_id} არც ფაილშია და არც ბაზაში`,
    }));
};

// query პარამეტრს არაუარყოფით მთელ რიცხვად აქცევს: არარსებული → fallback, არავალიდური → null.
const parseQueryInt = (value, fallback) => {
  if (value === undefined || value === "") return fallback;
  return /^\d{1,9}$/.test(String(value)) ? Number(value) : null;
};

// GET /texts?limit=&offset=
// აბრუნებს მიმდინარე მომხმარებლის ტექსტებს გვერდებად (კოლექციით და ნომრით), total-ით;
// თითო ტექსტს სწავლის პროგრესი აქვს (learnable_count, learned_count).
export const listTexts = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
    }

    const limit = parseQueryInt(req.query?.limit, DEFAULT_LIMIT);
    const offset = parseQueryInt(req.query?.offset, 0);
    if (limit === null || limit < 1 || limit > MAX_LIMIT) {
      return res.status(400).json({ message: `limit უნდა იყოს მთელი რიცხვი 1-დან ${MAX_LIMIT}-მდე` });
    }
    if (offset === null) {
      return res.status(400).json({ message: "offset უნდა იყოს არაუარყოფითი მთელი რიცხვი" });
    }

    const [countResult, rowsResult] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS total FROM texts WHERE user_id = $1", [userId]),
      pool.query(LIST_TEXTS_SQL, [userId, limit, offset, NOT_LEARNABLE_ENTRY_TYPE]),
    ]);

    return res.status(200).json({
      total: countResult.rows[0].total,
      limit,
      offset,
      count: rowsResult.rows.length,
      rows: rowsResult.rows,
    });
  } catch (err) {
    return next(err);
  }
};

// GET /texts/:id/words
// აბრუნებს მიმდინარე მომხმარებლის ერთ ტექსტს და მის სიტყვებს მისივე ლექსიკონიდან (vocabulary_words), ანბანით.
// თითო სიტყვას აქვს status (learned / needs / null) და learnable (საკუთარი სახელი არ ისწავლება);
// learnable_count და learned_count — ტექსტის პროგრესი, იგივე წესით, რაც GET /texts-ში.
// missing_keys — ტექსტის გასაღებები, რომლებიც ლექსიკონში ჯერ არ არის. სხვისი ან არარსებული ტექსტი → 404.
export const listTextWords = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
    }

    const textId = toPositiveInt(req.params?.id);
    if (!textId) {
      return res.status(400).json({ message: "ტექსტის id უნდა იყოს დადებითი მთელი რიცხვი" });
    }

    const textResult = await pool.query(
      `SELECT id, collection, source_text_id, language, slug, title, kind, parent_source_text_id,
         category, screen_label, topics, cardinality(words)::int AS word_count
       FROM texts
       WHERE id = $1 AND user_id = $2`,
      [textId, userId],
    );
    if (!textResult.rowCount) {
      return res.status(404).json({ message: "ტექსტი ვერ მოიძებნა" });
    }

    const wordsResult = await pool.query(TEXT_WORDS_SQL, [textId, userId]);
    const words = [];
    const missingKeys = [];
    for (const { key, ...entry } of wordsResult.rows) {
      if (entry.id === null) missingKeys.push(key);
      else words.push({ ...entry, learnable: entry.entry_type !== NOT_LEARNABLE_ENTRY_TYPE });
    }
    const learnable = words.filter((entry) => entry.learnable);

    return res.status(200).json({
      text: textResult.rows[0],
      word_keys: wordsResult.rowCount,
      found: words.length,
      learnable_count: learnable.length,
      learned_count: learnable.filter((entry) => entry.status === "learned").length,
      words,
      missing_keys: missingKeys,
    });
  } catch (err) {
    return next(err);
  }
};

// POST /texts/bulk
// ამატებს ან აახლებს მაქსიმუმ 1000 ტექსტს ერთ ტრანზაქციაში. ერთი არავალიდური ტექსტიც კი მთელ მოთხოვნას აჩერებს.
// მშობელი ტექსტი იმავე მოთხოვნაში ან ბაზაში უნდა იყოს. პასუხი აჩვენებს, ტექსტების რომელი სიტყვებია
// ლექსიკონში (vocabulary_words) ჯერ დაუმატებელი; ეს გაფრთხილებაა და ჩაწერას არ აჩერებს.
export const bulkUpsertTexts = async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
  }

  const rows = req.body?.rows;
  const bodyError = rowsBodyError(rows);
  if (bodyError) return res.status(400).json({ message: bodyError });

  const normalizedRows = rows.map((row) => normalizeText(row));
  const invalidRows = normalizedRows
    .map((result, index) => ({ row: index + 1, errors: result.errors }))
    .filter((result) => result.errors);
  if (invalidRows.length) {
    return res.status(400).json({
      message: "ზოგი ტექსტი არავალიდურია",
      errors: invalidRows.map(({ row, errors }) => ({ row, message: errors.join("; ") })),
    });
  }

  // ერთი მოთხოვნის შიგნით იგივე გასაღები (კოლექცია + source_text_id) ერთხელ ჩაიწერება, ბოლო მნიშვნელობით.
  const uniqueTexts = new Map();
  normalizedRows.forEach(({ text }, index) => {
    uniqueTexts.set(textKey(text.collection, text.source_text_id), { text, row: index + 1 });
  });

  let client;
  try {
    client = await pool.connect();

    const parentErrors = await findMissingParents(client, userId, [...uniqueTexts.values()], new Set(uniqueTexts.keys()));
    if (parentErrors.length) {
      return res.status(400).json({ message: "ზოგი ტექსტის მშობელი ვერ მოიძებნა", errors: parentErrors });
    }

    await client.query("BEGIN");
    let inserted = 0;
    let updated = 0;

    for (const { text } of uniqueTexts.values()) {
      const result = await client.query(UPSERT_SQL, [userId, ...textValues(text)]);
      if (result.rows[0]?.inserted) inserted += 1;
      else updated += 1;
    }

    // ტექსტების ყველა განსხვავებული (ენა, სიტყვა, POS), რომ შემოწმდეს, რომელია ლექსიკონში დაუმატებელი.
    const wordTriples = new Map();
    for (const { text } of uniqueTexts.values()) {
      for (const key of text.words) {
        const [word, partOfSpeech] = key.split("|");
        wordTriples.set(JSON.stringify([text.language, word, partOfSpeech]), [text.language, word, partOfSpeech]);
      }
    }
    const triples = [...wordTriples.values()];
    const missing = await client.query(MISSING_WORDS_SQL, [
      userId,
      triples.map(([language]) => language),
      triples.map(([, word]) => word),
      triples.map(([, , partOfSpeech]) => partOfSpeech),
    ]);

    await client.query("COMMIT");
    return res.status(201).json({
      received: rows.length,
      inserted,
      updated,
      skipped: rows.length - uniqueTexts.size,
      word_keys: triples.length,
      missing_word_keys: missing.rowCount,
      missing_word_keys_sample: missing.rows
        .slice(0, MISSING_SAMPLE_SIZE)
        .map((row) => `${row.word}|${row.part_of_speech}`),
    });
  } catch (err) {
    // ROLLBACK-ის შეცდომა იგნორდება, რომ next-ს თავდაპირველი შეცდომა გადაეცეს.
    if (client) await client.query("ROLLBACK").catch(() => {});
    // მშობლის FK შემოწმება COMMIT-ისას ხდება (მაგ. მშობელი ამასობაში წაიშალა).
    if (err?.code === "23503") {
      return res.status(409).json({ message: "ზოგი ტექსტის მშობელი ვერ მოიძებნა, არაფერი ჩაწერილა. სცადე თავიდან" });
    }
    return next(err);
  } finally {
    client?.release();
  }
};

// POST /texts/check
// ტექსტებს ისევე ამოწმებს, როგორც /bulk, ოღონდ ბაზაში არაფერს წერს (გვერდი შენახვამდე უშვებს).
// 200-ით აბრუნებს: errors — ტექსტები, რომლებსაც /bulk უარყოფდა (ველები ან მშობელი);
// missing_words — თითო ვალიდური ტექსტის სიტყვები, რომლებიც ლექსიკონში (vocabulary_words) ჯერ არ არის;
// missing_word_keys — ასეთი განსხვავებული (ენა, სიტყვა, POS)-ის რაოდენობა; word_keys — შემოწმებული განსხვავებულის რაოდენობა.
// row მოთხოვნის რიგითი ნომერია (1-დან).
export const checkTexts = async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
  }

  const rows = req.body?.rows;
  const bodyError = rowsBodyError(rows);
  if (bodyError) return res.status(400).json({ message: bodyError });

  try {
    const errors = [];
    const entries = [];
    rows.forEach((body, index) => {
      const result = normalizeText(body);
      if (result.errors) errors.push({ row: index + 1, message: result.errors.join("; ") });
      else entries.push({ text: result.text, row: index + 1 });
    });

    const requestKeys = new Set(entries.map(({ text }) => textKey(text.collection, text.source_text_id)));
    const parentErrors = await findMissingParents(pool, userId, entries, requestKeys);
    errors.push(...parentErrors);
    errors.sort((a, b) => a.row - b.row);

    // ვალიდური ტექსტების ყველა სიტყვა ერთ მოთხოვნაში: (row, ენა, სიტყვა, POS).
    const items = entries.flatMap(({ text, row }) =>
      text.words.map((key) => {
        const [word, partOfSpeech] = key.split("|");
        return [row, text.language, word, partOfSpeech];
      }),
    );
    const missing = items.length
      ? await pool.query(MISSING_WORDS_BY_ROW_SQL, [
          userId,
          items.map(([row]) => row),
          items.map(([, language]) => language),
          items.map(([, , word]) => word),
          items.map(([, , , partOfSpeech]) => partOfSpeech),
        ])
      : { rows: [] };

    const wordKeys = new Set(items.map(([, language, word, partOfSpeech]) => JSON.stringify([language, `${word}|${partOfSpeech}`])));
    const languageByRow = new Map(entries.map(({ text, row }) => [row, text.language]));
    const missingByRow = new Map();
    const distinctMissing = new Set();
    for (const { row_number: row, word, part_of_speech: partOfSpeech } of missing.rows) {
      const key = `${word}|${partOfSpeech}`;
      if (!missingByRow.has(row)) missingByRow.set(row, []);
      missingByRow.get(row).push(key);
      distinctMissing.add(JSON.stringify([languageByRow.get(row), key]));
    }

    return res.status(200).json({
      received: rows.length,
      errors,
      missing_words: [...missingByRow].map(([row, keys]) => ({ row, keys })),
      word_keys: wordKeys.size,
      missing_word_keys: distinctMissing.size,
    });
  } catch (err) {
    return next(err);
  }
};

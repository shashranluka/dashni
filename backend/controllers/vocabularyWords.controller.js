import { pool } from "../server.js";
import { deleteUserWordStatus } from "../services/userWordStatus.service.js";
import { parseId } from "../utils/parseId.js";

// კოდის ველების მაქსიმალური სიგრძე ემთხვევა მიგრაციის სვეტებს (20261205_create_vocabulary_words_table.sql).
const CODE_FIELDS = {
  part_of_speech: 30,
  word_form: 30,
  entry_type: 30,
  entry_subtype: 50,
};
// კოდი: პატარა ლათინური ასოები, ციფრები და "_", იწყება ასოთი (მაგ. noun, present_3sg).
const CODE_PATTERN = /^[a-z][a-z0-9_]*$/;
// ენის კოდი: იგივე წესი, რაც private-words-ის /bulk-ში.
const LANGUAGE_PATTERN = /^[a-z][a-z0-9_-]{1,49}$/;
const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const MAX_BULK_ROWS = 1000;
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 1000;

// პასუხებში დაბრუნებული სვეტები.
const COLUMNS = `id, user_id, language, word, part_of_speech, definition, lemma, lemma_definition,
  word_form, entry_type, entry_subtype, level, tags, created_at, updated_at`;

// ჩაწერს ახალ სიტყვას ან, თუ იგივე ენა + სიტყვა + POS უკვე არსებობს, დანარჩენ ველებს განაახლებს.
// (xmax = 0) ნიშნავს, რომ სტრიქონი ახალი ჩაიწერა და არა განახლდა.
const UPSERT_SQL = `INSERT INTO vocabulary_words
    (user_id, language, word, part_of_speech, definition, lemma, lemma_definition,
     word_form, entry_type, entry_subtype, level, tags)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  ON CONFLICT (user_id, language, word, part_of_speech)
  DO UPDATE SET
    definition = EXCLUDED.definition,
    lemma = EXCLUDED.lemma,
    lemma_definition = EXCLUDED.lemma_definition,
    word_form = EXCLUDED.word_form,
    entry_type = EXCLUDED.entry_type,
    entry_subtype = EXCLUDED.entry_subtype,
    level = EXCLUDED.level,
    tags = EXCLUDED.tags,
    updated_at = CURRENT_TIMESTAMP
  RETURNING ${COLUMNS}, (xmax = 0) AS inserted`;

const normalizeTags = (tags) => {
  const values = Array.isArray(tags) ? tags : (tags ?? "").toString().split(",");
  return [...new Set(values.map((tag) => toText(tag)).filter(Boolean))];
};

const toText = (value) => (value ?? "").toString().trim();
// ცარიელი არასავალდებულო ველი ბაზაში NULL-ად ინახება.
const toOptional = (value) => toText(value) || null;

// level: ერთი CEFR დონე ან რამდენიმე " / "-ით, მკაცრად ზრდადად (მაგ. "A2 / B1 / B2").
const isValidLevel = (level) => {
  const ranks = level.split(" / ").map((part) => CEFR_LEVELS.indexOf(part));
  return ranks.every((rank, index) => rank !== -1 && (index === 0 || rank > ranks[index - 1]));
};

// ამოწმებს და ასუფთავებს ერთ ჩანაწერს. აბრუნებს { entry }-ს ან { errors }-ს (შეცდომების სია).
const normalizeEntry = (body) => {
  const entry = {
    language: toText(body?.language).toLowerCase(),
    word: toText(body?.word),
    part_of_speech: toText(body?.part_of_speech),
    definition: toText(body?.definition),
    lemma: toOptional(body?.lemma),
    lemma_definition: toOptional(body?.lemma_definition),
    word_form: toOptional(body?.word_form),
    entry_type: toOptional(body?.entry_type),
    entry_subtype: toOptional(body?.entry_subtype),
    level: toOptional(body?.level),
    tags: normalizeTags(body?.tags),
  };

  const errors = [];
  if (!entry.word) errors.push("word სავალდებულოა");
  if (!entry.definition) errors.push("definition სავალდებულოა");
  if (!LANGUAGE_PATTERN.test(entry.language)) {
    errors.push("language უნდა იყოს 2-50 სიმბოლოიანი ლათინური კოდი (მაგ. english)");
  }
  if (!entry.part_of_speech) errors.push("part_of_speech სავალდებულოა");
  for (const [field, maxLength] of Object.entries(CODE_FIELDS)) {
    const value = entry[field];
    if (value && (value.length > maxLength || !CODE_PATTERN.test(value))) {
      errors.push(`${field} უნდა იყოს კოდი: პატარა ლათინური ასოები, ციფრები და "_", მაქსიმუმ ${maxLength} სიმბოლო`);
    }
  }
  if (entry.level && !isValidLevel(entry.level)) {
    errors.push('level უნდა იყოს A1–C2 ან რამდენიმე დონე ზრდადად " / "-ით (მაგ. "A2 / B1")');
  }

  return errors.length ? { errors } : { entry };
};

// ჩანაწერის ველები UPSERT_SQL-ის $2–$12 პარამეტრების რიგით.
const entryValues = (entry) => [
  entry.language,
  entry.word,
  entry.part_of_speech,
  entry.definition,
  entry.lemma,
  entry.lemma_definition,
  entry.word_form,
  entry.entry_type,
  entry.entry_subtype,
  entry.level,
  entry.tags,
];

// query პარამეტრს არაუარყოფით მთელ რიცხვად აქცევს: არარსებული → fallback, არავალიდური → null.
const parseQueryInt = (value, fallback) => {
  if (value === undefined || value === "") return fallback;
  return /^\d{1,9}$/.test(String(value)) ? Number(value) : null;
};

// GET /vocabulary-words?limit=&offset=
// აბრუნებს მიმდინარე მომხმარებლის ლექსიკონის სიტყვებს გვერდებად (ანბანით), total-ით.
export const listVocabularyWords = async (req, res, next) => {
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
      pool.query("SELECT COUNT(*)::int AS total FROM vocabulary_words WHERE user_id = $1", [userId]),
      pool.query(
        `SELECT ${COLUMNS}
         FROM vocabulary_words
         WHERE user_id = $1
         ORDER BY word, part_of_speech, language, id
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset],
      ),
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

// POST /vocabulary-words
// ამატებს ან (იგივე ენა + სიტყვა + POS) აახლებს ერთ სიტყვას. 201 — დაემატა, 200 — განახლდა.
export const upsertVocabularyWord = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
    }

    const { entry, errors } = normalizeEntry(req.body);
    if (errors) {
      return res.status(400).json({ message: "ჩანაწერი არავალიდურია", errors });
    }

    const result = await pool.query(UPSERT_SQL, [userId, ...entryValues(entry)]);
    const { inserted, ...data } = result.rows[0];

    return res.status(inserted ? 201 : 200).json({
      message: inserted ? "სიტყვა დაემატა" : "სიტყვა განახლდა",
      data,
    });
  } catch (err) {
    return next(err);
  }
};

// POST /vocabulary-words/bulk
// ამატებს ან აახლებს მაქსიმუმ 1000 სიტყვას ერთ ტრანზაქციაში. ერთი არავალიდური ჩანაწერიც კი მთელ მოთხოვნას აჩერებს.
export const bulkUpsertVocabularyWords = async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
  }

  const rows = req.body?.rows;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ message: "rows უნდა იყოს არაცარიელი მასივი" });
  }
  if (rows.length > MAX_BULK_ROWS) {
    return res.status(400).json({ message: `ერთ ჯერზე მაქსიმუმ ${MAX_BULK_ROWS} სიტყვის დამატებაა შესაძლებელი` });
  }

  const normalizedRows = rows.map((row) => normalizeEntry(row));
  const invalidRows = normalizedRows
    .map((result, index) => ({ row: index + 1, errors: result.errors }))
    .filter((result) => result.errors);
  if (invalidRows.length) {
    return res.status(400).json({
      message: "ზოგი ჩანაწერი არავალიდურია",
      errors: invalidRows.map(({ row, errors }) => ({ row, message: errors.join("; ") })),
    });
  }

  // ერთი მოთხოვნის შიგნით იგივე გასაღები (ენა + სიტყვა + POS, როგორც უნიკალურ ინდექსში) ერთხელ ჩაიწერება, ბოლო მნიშვნელობით.
  const uniqueEntries = new Map();
  for (const { entry } of normalizedRows) {
    uniqueEntries.set(JSON.stringify([entry.language, entry.word, entry.part_of_speech]), entry);
  }

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    let inserted = 0;
    let updated = 0;

    for (const entry of uniqueEntries.values()) {
      const result = await client.query(UPSERT_SQL, [userId, ...entryValues(entry)]);
      if (result.rows[0]?.inserted) inserted += 1;
      else updated += 1;
    }

    await client.query("COMMIT");
    return res.status(201).json({
      received: rows.length,
      inserted,
      updated,
      skipped: rows.length - uniqueEntries.size,
    });
  } catch (err) {
    // ROLLBACK-ის შეცდომა იგნორდება, რომ next-ს თავდაპირველი შეცდომა გადაეცეს.
    if (client) await client.query("ROLLBACK").catch(() => {});
    return next(err);
  } finally {
    client?.release();
  }
};

// PUT /vocabulary-words/:id
// ცვლის მიმდინარე მომხმარებლის ჩანაწერს მთლიანად: გამოტოვებული არასავალდებულო ველი NULL ხდება.
export const updateVocabularyWord = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
    }

    const id = parseId(req.params?.id);
    if (!id) {
      return res.status(400).json({ message: "არასწორი სიტყვის id" });
    }

    const { entry, errors } = normalizeEntry(req.body);
    if (errors) {
      return res.status(400).json({ message: "ჩანაწერი არავალიდურია", errors });
    }

    const result = await pool.query(
      `UPDATE vocabulary_words
       SET language = $1,
           word = $2,
           part_of_speech = $3,
           definition = $4,
           lemma = $5,
           lemma_definition = $6,
           word_form = $7,
           entry_type = $8,
           entry_subtype = $9,
           level = $10,
           tags = $11,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $12 AND user_id = $13
       RETURNING ${COLUMNS}`,
      [...entryValues(entry), id, userId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "სიტყვა ვერ მოიძებნა" });
    }

    return res.status(200).json({
      message: "სიტყვა განახლდა",
      data: result.rows[0],
    });
  } catch (err) {
    if (err?.code === "23505") {
      return res.status(409).json({ message: "ეს სიტყვა ამ ენითა და მეტყველების ნაწილით უკვე არსებობს" });
    }
    return next(err);
  }
};

// DELETE /vocabulary-words/:id
// შლის მიმდინარე მომხმარებლის ჩანაწერს და მასთან დაკავშირებულ სწავლის სტატუსს ერთ ტრანზაქციაში.
export const deleteVocabularyWord = async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
  }

  const id = parseId(req.params?.id);
  if (!id) {
    return res.status(400).json({ message: "არასწორი სიტყვის id" });
  }

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // ჯერ ვშლით სიტყვას; თუ ჩანაწერი ამ მომხმარებელს არ ეკუთვნის ან არ არსებობს, ვაუქმებთ ტრანზაქციას.
    const result = await client.query(
      `DELETE FROM vocabulary_words
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId],
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "სიტყვა ვერ მოიძებნა" });
    }

    // იმავე ტრანზაქციაში ვშლით user_word_status ჩანაწერსაც, რომ წაშლილი სიტყვის სტატუსი არ დარჩეს.
    await deleteUserWordStatus({
      userId,
      wordId: id,
      source: "vocabulary",
      client,
    });

    await client.query("COMMIT");
    return res.status(200).json({ message: "სიტყვა წაიშალა" });
  } catch (err) {
    // ROLLBACK-ის შეცდომა იგნორდება, რომ next-ს თავდაპირველი შეცდომა გადაეცეს.
    if (client) await client.query("ROLLBACK").catch(() => {});
    return next(err);
  } finally {
    client?.release();
  }
};

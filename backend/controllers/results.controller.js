import { pool } from "../server.js";
import { parseId } from "../utils/parseId.js";

// სიტყვის წყარო → ცხრილი და სვეტები, საიდანაც GET სიტყვას და თარგმანს იღებს.
// private და vocabulary ჩანაწერები მხოლოდ საკუთარ მომხმარებელს ეკუთვნის (ownedByUser: true).
const WORD_SOURCES = {
  public: { table: "words", wordCol: "the_word", translationCol: "translation", ownedByUser: false },
  private: { table: "private_words", wordCol: "word", translationCol: "definition", ownedByUser: true },
  vocabulary: { table: "vocabulary_words", wordCol: "word", translationCol: "definition", ownedByUser: true },
};

/**
 * შენახავს მომხმარებლის სიტყვების სტატუსს (ნასწავლი/სასწავლი)
 * UPSERT: თუ ჩანაწერი უკვე არსებობს, განახლდება; თუ არა, შეიქმნება
 * private და vocabulary წყაროების id ჩაიწერება მხოლოდ მაშინ, თუ ჩანაწერი მიმდინარე
 * მომხმარებელს ეკუთვნის; დანარჩენი გამოტოვდება (skipped_count).
 *
 * Request body: {
 *   learned_words: Array<{ word_id: INTEGER, source: "public" | "private" | "vocabulary" }>,
 *   needs_learning_words: Array<{ word_id: INTEGER, source: "public" | "private" | "vocabulary" }>
 * }
 */
export const saveWordStatus = async (req, res, next) => {
  let client;
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
    }

    const {
      learned_words = [],
      needs_learning_words = [],
    } = req.body || {};

    const toWordEntries = (arr, status) => {
      if (!Array.isArray(arr)) return [];

      return arr
        .map((item) => {
          // word_id მოწმდება INTEGER-ის ფარგლებში, რომ დიდმა რიცხვმა jsonb_to_recordset-ში 500 არ გამოიწვიოს.
          const wordId = parseId(item?.word_id ?? item?.id);
          if (!wordId) return null;

          const source = Object.hasOwn(WORD_SOURCES, item?.source) ? item.source : null;

          if (!source) return null;

          return { word_id: wordId, source, status };
        })
        .filter(Boolean);
    };

    const incomingLearnedEntries = toWordEntries(learned_words, "learned");
    const incomingNeedsEntries = toWordEntries(needs_learning_words, "needs");

    const incomingMap = new Map();
    const makeKey = (source, wordId) => `${source}:${wordId}`;

    for (const entry of incomingLearnedEntries) {
      incomingMap.set(makeKey(entry.source, entry.word_id), entry);
    }

    for (const entry of incomingNeedsEntries) {
      incomingMap.set(makeKey(entry.source, entry.word_id), entry);
    }

    const rowsToUpsert = [...incomingMap.values()];

    if (rowsToUpsert.length === 0) {
      return res.status(200).json({
        message: "სტატუსის განახლებისთვის ვალიდური მონაცემები არ მოიძებნა",
        upserted_count: 0,
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    // private და vocabulary სტრიქონი მხოლოდ მომხმარებლის საკუთარ ჩანაწერზე ჩაიწერება.
    const upsertResult = await client.query(
      `WITH input_rows AS (
         SELECT DISTINCT ON (r.source, r.word_id)
           r.source,
           r.word_id,
           r.status
         FROM jsonb_to_recordset($2::jsonb) AS r(source TEXT, word_id INTEGER, status TEXT)
       )
       INSERT INTO user_word_status (user_id, source, word_id, status, updated_at)
       SELECT $1, source, word_id, status, CURRENT_TIMESTAMP
       FROM input_rows
       WHERE source = 'public'
          OR (source = 'private' AND EXISTS (
                SELECT 1 FROM private_words p WHERE p.id = input_rows.word_id AND p.user_id = $1
              ))
          OR (source = 'vocabulary' AND EXISTS (
                SELECT 1 FROM vocabulary_words v WHERE v.id = input_rows.word_id AND v.user_id = $1
              ))
       ON CONFLICT (user_id, source, word_id)
       DO UPDATE SET
         status = EXCLUDED.status,
         updated_at = CURRENT_TIMESTAMP`,
      [userId, JSON.stringify(rowsToUpsert)],
    );

    await client.query("COMMIT");

    return res.status(200).json({
      message: "სიტყვების სტატუსი განახლდა",
      upserted_count: upsertResult.rowCount,
      skipped_count: rowsToUpsert.length - upsertResult.rowCount,
    });
  } catch (err) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    return next(err);
  } finally {
    client?.release();
  }
};

/**
 * იღებს მომხმარებლის სიტყვების სტატუსს
 * 
 * Query: source = public | private | vocabulary
 *
 * Response: {
 *   learned_word_ids: INTEGER[],
 *   needs_learning_word_ids: INTEGER[],
 *   updated_at: TIMESTAMP
 * }
 */
export const getWordStatus = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "ავტორიზაცია აუცილებელია" });
    }

    const requestedSource = req.query?.source;
    const normalizedSource = Object.hasOwn(WORD_SOURCES, requestedSource) ? requestedSource : null;

    if (!normalizedSource) {
      return res.status(400).json({ message: "source უნდა იყოს public, private ან vocabulary" });
    }

    // ცხრილისა და სვეტების სახელები მხოლოდ WORD_SOURCES-იდან მოდის, მომხმარებლის შეყვანიდან არა.
    const { table, wordCol, translationCol, ownedByUser } = WORD_SOURCES[normalizedSource];
    const ownerCondition = ownedByUser ? " AND w.user_id = uws.user_id" : "";

    const result = await pool.query(
      `SELECT uws.source, uws.word_id, uws.status, uws.updated_at,
              w.${wordCol} AS the_word, w.${translationCol} AS translation, w.language
       FROM user_word_status uws
       LEFT JOIN ${table} w ON w.id = uws.word_id${ownerCondition}
       WHERE uws.user_id = $1 AND uws.source = $2;`,
      [userId, normalizedSource],
    );

    // თუ ჩანაწერი არ მოიძებნა, ვაბრუნებთ ცარიელ მასივებს
    if (result.rows.length === 0) {
      return res.status(200).json({
        learned_word_ids: [],
        needs_learning_word_ids: [],
        learned_words: [],
        needs_learning_words: [],
        updated_at: null,
      });
    }

    const learnedRows = result.rows.filter((row) => row.status === "learned");
    const needsRows = result.rows.filter((row) => row.status === "needs");

    const learnedWordIds = [...new Set(learnedRows.map((row) => row.word_id))];
    const needsWordIds = [...new Set(needsRows.map((row) => row.word_id))];

    const updatedAt = result.rows
      .map((row) => row.updated_at)
      .filter(Boolean)
      .sort((a, b) => new Date(b) - new Date(a))[0] || null;

    return res.status(200).json({
      learned_word_ids: learnedWordIds,
      needs_learning_word_ids: needsWordIds,
      learned_words: learnedRows,
      needs_learning_words: needsRows,
      updated_at: updatedAt,
    });
  } catch (err) {
    return next(err);
  }
};

import { pool } from "../server.js";
import { parseId } from "../utils/parseId.js";

// user_word_status.source სვეტის დაშვებული მნიშვნელობები (ემთხვევა ბაზის CHECK შეზღუდვას).
const ALLOWED_SOURCES = new Set(["public", "private", "vocabulary"]);

export const deleteUserWordStatus = async ({
  userId,
  wordId,
  source,
  client = pool,
}) => {
  const normalizedUserId = parseId(userId);
  const normalizedWordId = parseId(wordId);
  const normalizedSource = ALLOWED_SOURCES.has(source) ? source : null;

  if (!normalizedUserId) {
    throw new Error("არასწორი userId");
  }

  if (!normalizedWordId) {
    throw new Error("არასწორი wordId");
  }

  if (!normalizedSource) {
    throw new Error("source უნდა იყოს public, private ან vocabulary");
  }

  const result = await client.query(
    `DELETE FROM user_word_status
     WHERE user_id = $1
       AND word_id = $2
       AND source = $3`,
    [normalizedUserId, normalizedWordId, normalizedSource],
  );

  return {
    deleted: result.rowCount > 0,
    rowCount: result.rowCount,
  };
};
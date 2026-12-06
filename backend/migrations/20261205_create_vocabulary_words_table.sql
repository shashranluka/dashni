-- Migration: Create vocabulary_words table
-- მიზანი: ლექსიკონის სიტყვები (მაგ. ინგლისურ-ქართული) private_words-ისგან ცალკე ცხრილში,
-- მეტყველების ნაწილითა და სხვა ლექსიკური ველებით. private_words არ იცვლება.
-- გაშვება: ერთხელ, ხელით, backend 1.4.0-ის deploy-მდე. ხელახლა გაშვება უვნებელია (IF NOT EXISTS).

BEGIN;

-- ქმნის vocabulary_words ცხრილს, თუ უკვე არ არსებობს.
-- ცარიელი არასავალდებულო ველი ინახება როგორც NULL (API ცარიელ სტრიქონს NULL-ად გარდაქმნის).
CREATE TABLE IF NOT EXISTS vocabulary_words (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- ენის კოდი ნაგულისხმევის გარეშე: ყოველი ჩანაწერი ენას ცალსახად ასახელებს.
  language VARCHAR(50) NOT NULL,
  word TEXT NOT NULL,
  -- მეტყველების ნაწილი სავალდებულოა: ერთი სიტყვა სხვადასხვა POS-ით ცალკე ჩანაწერია.
  part_of_speech VARCHAR(30) NOT NULL,
  definition TEXT NOT NULL,
  lemma TEXT,
  lemma_definition TEXT,
  word_form VARCHAR(30),
  entry_type VARCHAR(30),
  entry_subtype VARCHAR(50),
  -- CEFR დონე: "B1" ან რამდენიმე ზრდადად, მაგ. "A2 / B1 / B2".
  level VARCHAR(30),
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- სავალდებულო ველები ცარიელი არ უნდა იყოს, თუნდაც ჩანაწერი API-ს გვერდის ავლით ჩაიწეროს (SQL იმპორტი).
  CONSTRAINT chk_vocabulary_words_language CHECK (btrim(language) <> ''),
  CONSTRAINT chk_vocabulary_words_word CHECK (btrim(word) <> ''),
  CONSTRAINT chk_vocabulary_words_part_of_speech CHECK (btrim(part_of_speech) <> ''),
  CONSTRAINT chk_vocabulary_words_definition CHECK (btrim(definition) <> '')
);

-- ერთ მომხმარებელზე ერთი ენის სიტყვა ერთი მეტყველების ნაწილით მხოლოდ ერთხელ (API-ის ON CONFLICT ამ ინდექსს იყენებს).
-- user_id პირველი სვეტია, ამიტომ user_id-ით ფილტრაციასაც ეს ინდექსი ემსახურება და ცალკე ინდექსი საჭირო არ არის.
CREATE UNIQUE INDEX IF NOT EXISTS uq_vocabulary_words_user_language_word_pos
ON vocabulary_words(user_id, language, word, part_of_speech);

COMMIT;

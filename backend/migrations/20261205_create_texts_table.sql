-- Migration: Create texts table
-- მიზანი: ტექსტები (მაგ. Lumosity-ის ბარათები) და თითოეული ტექსტის ლექსიკა.
-- words-ის ყოველი ელემენტი "word|part_of_speech" გასაღებია და იმავე მომხმარებლის
-- vocabulary_words-ის ჩანაწერს მიუთითებს, ტექსტის ენით (language).
-- გაშვება: ერთხელ, ხელით, backend 1.5.0-ის deploy-მდე. ხელახლა გაშვება უვნებელია (IF NOT EXISTS).

BEGIN;

-- ქმნის texts ცხრილს, თუ უკვე არ არსებობს.
-- ცხრილი მომხმარებლისეულია (user_id), როგორც vocabulary_words: words-ის გასაღებები
-- კონკრეტული მომხმარებლის ლექსიკონს ეკუთვნის.
CREATE TABLE IF NOT EXISTS texts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- წყარო: კოლექცია (მაგ. "lumosity") და ტექსტის ნომერი ამ კოლექციაში (texts.csv-ის text_id).
  collection VARCHAR(50) NOT NULL,
  source_text_id INTEGER NOT NULL,
  -- ტექსტის ენა ნაგულისხმევის გარეშე: words-ის გასაღებები vocabulary_words-ში ამ ენით იძებნება.
  language VARCHAR(50) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  title TEXT NOT NULL,
  -- ტექსტის სახე, მაგ. "card" (ბარათი) ან "rsc" (ბარათის დამატებითი ტექსტი).
  kind VARCHAR(30) NOT NULL,
  -- მშობელი ტექსტის source_text_id იმავე კოლექციაში (მაგ. rsc-სთვის მისი ბარათი), ან NULL.
  parent_source_text_id INTEGER,
  category VARCHAR(50),
  screen_label VARCHAR(50),
  -- ეკრანის სურათის ფაილის სახელი.
  screen TEXT,
  topics TEXT[] NOT NULL DEFAULT '{}',
  words TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- ერთ მომხმარებელზე კოლექციის ერთი ტექსტი მხოლოდ ერთხელ (იმპორტის ON CONFLICT ამას გამოიყენებს).
  -- user_id პირველი სვეტია, ამიტომ user_id-ით ფილტრაციასაც ეს ინდექსი ემსახურება.
  CONSTRAINT uq_texts_user_collection_source UNIQUE (user_id, collection, source_text_id),
  -- მშობელი ტექსტი უნდა არსებობდეს იმავე მომხმარებელთან და კოლექციაში.
  -- შემოწმება COMMIT-ისას ხდება, ამიტომ ერთ ტრანზაქციაში ჩაწერის რიგს მნიშვნელობა არ აქვს.
  -- მშობლის წაშლა, სანამ შვილი არსებობს, აკრძალულია; მომხმარებლის წაშლა ორივეს ერთად შლის.
  CONSTRAINT fk_texts_parent FOREIGN KEY (user_id, collection, parent_source_text_id)
    REFERENCES texts (user_id, collection, source_text_id)
    DEFERRABLE INITIALLY DEFERRED,
  -- სავალდებულო ველები ცარიელი არ უნდა იყოს, თუნდაც ჩანაწერი API-ს გვერდის ავლით ჩაიწეროს (SQL იმპორტი).
  CONSTRAINT chk_texts_collection CHECK (btrim(collection) <> ''),
  CONSTRAINT chk_texts_language CHECK (btrim(language) <> ''),
  CONSTRAINT chk_texts_slug CHECK (btrim(slug) <> ''),
  CONSTRAINT chk_texts_title CHECK (btrim(title) <> ''),
  CONSTRAINT chk_texts_kind CHECK (btrim(kind) <> ''),
  CONSTRAINT chk_texts_source_text_id CHECK (source_text_id > 0),
  CONSTRAINT chk_texts_parent_not_self CHECK (parent_source_text_id IS NULL OR parent_source_text_id <> source_text_id)
);

-- ძებნა თემით და სიტყვით: topics @> ARRAY['memory'], words @> ARRAY['sleep|noun'].
CREATE INDEX IF NOT EXISTS idx_texts_topics ON texts USING GIN (topics);
CREATE INDEX IF NOT EXISTS idx_texts_words ON texts USING GIN (words);

COMMIT;

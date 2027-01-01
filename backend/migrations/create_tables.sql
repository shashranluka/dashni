-- dashni-ის სრული სქემა ახალი, ცარიელი ბაზისთვის.
-- ემთხვევა dev ბაზას (dashni_db, აწყობილი production-ის dump-იდან) 2026-12-06-ის მდგომარეობით:
-- ამ საქაღალდის ყველა მიგრაციის შედეგს და იმასაც, რაც ბაზაში მიგრაციის გარეშე დაემატა
-- (users.role, lexicons.show_to_users, audio_data, audio_segments).
-- არსებულ ბაზაზე არ ეშვება: იქ ცვლილება თარიღიანი მიგრაციით შედის. ახალი მიგრაციის დამატებისას ეს ფაილიც განაახლე.
-- გაშვება: psql -v ON_ERROR_STOP=1 -d <ბაზა> -f create_tables.sql. ხელახლა გაშვება არაფერს ცვლის (IF NOT EXISTS).

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- მომხმარებლები. role: user, editor ან admin. is_private_contributor პირად სიტყვებს, ლექსიკონსა და ტექსტებს უშვებს.
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uuid UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  img VARCHAR(500),
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'editor', 'admin')),
  is_private_contributor BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- საჯარო სიტყვები.
CREATE TABLE IF NOT EXISTS words (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  the_word VARCHAR(255) NOT NULL,
  translation VARCHAR(500),
  language VARCHAR(50) DEFAULT 'tushetian',
  definition TEXT,
  part_of_speech VARCHAR(50),
  base_form VARCHAR(255),
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_words_the_word ON words(the_word);
CREATE INDEX IF NOT EXISTS idx_words_language ON words(language);
CREATE INDEX IF NOT EXISTS idx_words_user_id ON words(user_id);
CREATE INDEX IF NOT EXISTS idx_words_is_public ON words(is_public);

-- დაუმუშავებელი ლექსიკონების ჩანაწერები. show_to_users-ს admin-ი მართავს.
CREATE TABLE IF NOT EXISTS lexicons (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  lexicon_name VARCHAR(255) NOT NULL,
  show_to_users BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lexicons_name ON lexicons(lexicon_name);
CREATE UNIQUE INDEX IF NOT EXISTS uq_lexicons_text_name ON lexicons(text, lexicon_name);
CREATE INDEX IF NOT EXISTS idx_lexicons_text_trgm ON lexicons USING GIN (text gin_trgm_ops);

-- მომხმარებლის პირადი სიტყვები.
CREATE TABLE IF NOT EXISTS private_words (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  definition TEXT NOT NULL,
  language VARCHAR(50) NOT NULL DEFAULT 'tushetian',
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_private_words_user_word ON private_words(user_id, word);
CREATE INDEX IF NOT EXISTS idx_private_words_user_id ON private_words(user_id);

-- სიტყვის სტატუსი მომხმარებლისთვის (ნასწავლია / სასწავლია): საჯარო (words), პირადი (private_words)
-- ან ლექსიკონის (vocabulary_words) სიტყვისთვის (add_results_table.sql, 20261206_add_vocabulary_source_to_user_word_status.sql).
CREATE TABLE IF NOT EXISTS user_word_status (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('public', 'private', 'vocabulary')),
  word_id INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('learned', 'needs')),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_user_source_word UNIQUE (user_id, source, word_id)
);

CREATE INDEX IF NOT EXISTS idx_uws_user_source_status ON user_word_status(user_id, source, status);
CREATE INDEX IF NOT EXISTS idx_uws_user_source_word ON user_word_status(user_id, source, word_id);

-- ლექსიკონის სიტყვები მეტყველების ნაწილით (20261205_create_vocabulary_words_table.sql).
CREATE TABLE IF NOT EXISTS vocabulary_words (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language VARCHAR(50) NOT NULL,
  word TEXT NOT NULL,
  part_of_speech VARCHAR(30) NOT NULL,
  definition TEXT NOT NULL,
  lemma TEXT,
  lemma_definition TEXT,
  word_form VARCHAR(30),
  entry_type VARCHAR(30),
  entry_subtype VARCHAR(50),
  level VARCHAR(30),
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_vocabulary_words_language CHECK (btrim(language) <> ''),
  CONSTRAINT chk_vocabulary_words_word CHECK (btrim(word) <> ''),
  CONSTRAINT chk_vocabulary_words_part_of_speech CHECK (btrim(part_of_speech) <> ''),
  CONSTRAINT chk_vocabulary_words_definition CHECK (btrim(definition) <> '')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vocabulary_words_user_language_word_pos
ON vocabulary_words(user_id, language, word, part_of_speech);

-- ტექსტები და მათი ლექსიკა: words-ის ელემენტი "word|part_of_speech" გასაღებია (20261205_create_texts_table.sql).
CREATE TABLE IF NOT EXISTS texts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  collection VARCHAR(50) NOT NULL,
  source_text_id INTEGER NOT NULL,
  language VARCHAR(50) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  title TEXT NOT NULL,
  kind VARCHAR(30) NOT NULL,
  parent_source_text_id INTEGER,
  category VARCHAR(50),
  screen_label VARCHAR(50),
  screen TEXT,
  topics TEXT[] NOT NULL DEFAULT '{}',
  words TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_texts_user_collection_source UNIQUE (user_id, collection, source_text_id),
  CONSTRAINT fk_texts_parent FOREIGN KEY (user_id, collection, parent_source_text_id)
    REFERENCES texts (user_id, collection, source_text_id)
    DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT chk_texts_collection CHECK (btrim(collection) <> ''),
  CONSTRAINT chk_texts_language CHECK (btrim(language) <> ''),
  CONSTRAINT chk_texts_slug CHECK (btrim(slug) <> ''),
  CONSTRAINT chk_texts_title CHECK (btrim(title) <> ''),
  CONSTRAINT chk_texts_kind CHECK (btrim(kind) <> ''),
  CONSTRAINT chk_texts_source_text_id CHECK (source_text_id > 0),
  CONSTRAINT chk_texts_parent_not_self CHECK (parent_source_text_id IS NULL OR parent_source_text_id <> source_text_id)
);

CREATE INDEX IF NOT EXISTS idx_texts_topics ON texts USING GIN (topics);
CREATE INDEX IF NOT EXISTS idx_texts_words ON texts USING GIN (words);

-- აუდიოს ტექსტი და სეგმენტები (ზღაპარი, რედაქტორის გვერდი). audio_data-ს backend ახლა არ იყენებს.
CREATE TABLE IF NOT EXISTS audio_data (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  file_path VARCHAR(500),
  status VARCHAR(50) DEFAULT 'active',
  content TEXT NOT NULL,
  language VARCHAR(50) DEFAULT 'თუშური',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audio_data_language ON audio_data(language);
CREATE INDEX IF NOT EXISTS idx_audio_data_status ON audio_data(status);

CREATE TABLE IF NOT EXISTS audio_segments (
  id SERIAL PRIMARY KEY,
  time VARCHAR(10) NOT NULL,
  text TEXT NOT NULL,
  audio_file VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audio_segments_time ON audio_segments(time);

-- ავტორიზაციის ჟურნალი (create_logs.sql). event_type: login_success, login_failed, logout, register.
CREATE TABLE IF NOT EXISTS auth_log (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  email VARCHAR(255),
  event_type VARCHAR(32) NOT NULL,
  reason VARCHAR(128),
  user_agent TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_auth_log_user_id ON auth_log(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_log_email ON auth_log(email);
CREATE INDEX IF NOT EXISTS idx_auth_log_event_type ON auth_log(event_type);
CREATE INDEX IF NOT EXISTS idx_auth_log_created_at ON auth_log(created_at);

-- უსაფრთხოების მოვლენები (create_logs.sql). severity: low, medium, high.
CREATE TABLE IF NOT EXISTS security_events (
  id BIGSERIAL PRIMARY KEY,
  event_type VARCHAR(64) NOT NULL,
  severity VARCHAR(16) NOT NULL DEFAULT 'low',
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  ip_masked VARCHAR(64),
  user_agent TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_security_events_type ON security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_actor_user_id ON security_events(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON security_events(created_at);
CREATE INDEX IF NOT EXISTS idx_security_events_metadata_gin ON security_events USING GIN (metadata);

-- ლექსიკონებში ძიების ჟურნალი (create_lexicon_search_log.sql, add_db_query_ms_to_lexicon_search_log.sql).
CREATE TABLE IF NOT EXISTS lexicon_search_log (
  id SERIAL PRIMARY KEY,
  query_text TEXT NOT NULL,
  lexicon_name TEXT,
  is_authenticated BOOLEAN NOT NULL,
  result_count INTEGER NOT NULL,
  result_size_bytes INTEGER NOT NULL,
  db_query_ms INTEGER NOT NULL DEFAULT 0,
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lexicon_search_log_requested_at ON lexicon_search_log(requested_at);

-- აუდიოს მონაცემების მოთხოვნების ჟურნალი (create_audioData_usage_log.sql).
CREATE TABLE IF NOT EXISTS audiodata_usage_log (
  id SERIAL PRIMARY KEY,
  is_authenticated BOOLEAN NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result_size_bytes INTEGER NOT NULL,
  db_query_ms INTEGER NOT NULL
);

-- თამაშის სესიების ჟურნალი (create_game_session_logs.sql).
CREATE TABLE IF NOT EXISTS game_session_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_authenticated BOOLEAN,
  segment_id INTEGER,
  direction TEXT,
  game_type TEXT,
  selection_mode TEXT,
  word_count INTEGER,
  word_filter TEXT,
  learned_word_ids INTEGER[],
  needs_learning_word_ids INTEGER[],
  score INTEGER,
  attempts INTEGER,
  params JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_game_session_logs_user_id ON game_session_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_game_session_logs_segment_id ON game_session_logs(segment_id);
CREATE INDEX IF NOT EXISTS idx_game_session_logs_created_at ON game_session_logs(created_at);

COMMIT;

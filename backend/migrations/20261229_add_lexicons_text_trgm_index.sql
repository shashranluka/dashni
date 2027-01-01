-- ლექსიკონებში ტექსტით ძიების (ILIKE '%...%') დასაჩქარებლად pg_trgm GIN ინდექსი.
-- გაშვება არსებულ ბაზაზე: psql -v ON_ERROR_STOP=1 -d <ბაზა> -f 20261229_add_lexicons_text_trgm_index.sql

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_lexicons_text_trgm ON lexicons USING GIN (text gin_trgm_ops);

COMMIT;

-- Migration: allow "vocabulary" as a user_word_status source
-- მიზანი: სწავლის სტატუსი (ნასწავლია / სასწავლია) ლექსიკონის (vocabulary_words) სიტყვებზეც,
-- რომ ტექსტის სიტყვები თამაშით ისწავლებოდეს. word_id ამ შემთხვევაში vocabulary_words.id-ია.
-- ცვლილება მხოლოდ აფართოებს დაშვებულ მნიშვნელობებს: არსებული public/private ჩანაწერები და ძველი backend უცვლელად მუშაობს.
-- გაშვება: ერთხელ, ხელით, backend 1.9.0-ის deploy-მდე. ხელახლა გაშვება უვნებელია (DROP IF EXISTS + ADD).

BEGIN;

-- ძველი შეზღუდვა: CHECK (source IN ('public', 'private')), სახელი PostgreSQL-მა ავტომატურად მისცა.
ALTER TABLE user_word_status DROP CONSTRAINT IF EXISTS user_word_status_source_check;

-- ახალი შეზღუდვა იმავე სახელით; არსებულ სტრიქონებს ამოწმებს (ყველა public/private-ია).
ALTER TABLE user_word_status
  ADD CONSTRAINT user_word_status_source_check CHECK (source IN ('public', 'private', 'vocabulary'));

COMMIT;

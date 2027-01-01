import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { startApp } from "./helpers.js";

// before/after საერთო describe-ში უნდა იყოს: ფაილის დონეზე Node 20 before-ს არ ელოდება.
describe("სიტყვები", () => {
  let app;
  let owner;
  let stranger;
  before(async () => {
    app = await startApp();
    owner = await app.createUser("owner");
    stranger = await app.createUser("stranger");
  });
  after(() => app?.stop());

  const addPrivateWord = async (user, word) => {
    const { rows } = await app.db.query(
      "INSERT INTO private_words (user_id, word, definition) VALUES ($1, $2, 'განმარტება') RETURNING id",
      [user.id, word],
    );
    return rows[0].id;
  };
  const addVocabularyWord = async (user, word) => {
    const { rows } = await app.db.query(
      `INSERT INTO vocabulary_words (user_id, language, word, part_of_speech, definition)
       VALUES ($1, 'english', $2, 'noun', 'განმარტება') RETURNING id`,
      [user.id, word],
    );
    return rows[0].id;
  };
  const saveStatus = (user, body) => app.request("POST", "/api/results/word-status", { user, body });
  const readStatus = (user, source) => app.request("GET", `/api/results/word-status?source=${source}`, { user });

  describe("სიტყვის სტატუსი", () => {
    test("სხვისი პირადი სიტყვის სტატუსი არ ინახება", async () => {
      const own = await addPrivateWord(owner, "own-1");
      const foreign = await addPrivateWord(stranger, "secret-1");
      const saved = await saveStatus(owner, {
        learned_words: [{ word_id: own, source: "private" }, { word_id: foreign, source: "private" }],
      });
      assert.equal(saved.status, 200);
      assert.equal(saved.json.upserted_count, 1);
      assert.equal(saved.json.skipped_count, 1);

      const read = await readStatus(owner, "private");
      assert.match(read.text, /own-1/);
      assert.doesNotMatch(read.text, /secret-1/);
    });

    test("სხვისი ლექსიკონის სიტყვის სტატუსი არ ინახება", async () => {
      const own = await addVocabularyWord(owner, "voc-own");
      const foreign = await addVocabularyWord(stranger, "voc-secret");
      const saved = await saveStatus(owner, {
        needs_learning_words: [{ word_id: own, source: "vocabulary" }, { word_id: foreign, source: "vocabulary" }],
      });
      assert.equal(saved.json.upserted_count, 1);
      assert.doesNotMatch((await readStatus(owner, "vocabulary")).text, /voc-secret/);
    });

    test("ბაზაში უკვე ჩაწერილი სხვისი id სიტყვას მაინც არ აჩვენებს", async () => {
      const foreign = await addPrivateWord(stranger, "secret-2");
      await app.db.query(
        "INSERT INTO user_word_status (user_id, source, word_id, status) VALUES ($1, 'private', $2, 'learned')",
        [owner.id, foreign],
      );
      const read = await readStatus(owner, "private");
      assert.equal(read.status, 200);
      assert.doesNotMatch(read.text, /secret-2/);
    });

    test("საჯარო სიტყვის სტატუსი ინახება და იცვლება", async () => {
      const { rows } = await app.db.query("INSERT INTO words (the_word, translation) VALUES ('public-1', 'x') RETURNING id");
      const entry = { word_id: rows[0].id, source: "public" };
      await saveStatus(owner, { learned_words: [entry] });
      assert.deepEqual((await readStatus(owner, "public")).json.learned_word_ids, [entry.word_id]);

      await saveStatus(owner, { needs_learning_words: [entry] });
      const changed = (await readStatus(owner, "public")).json;
      assert.deepEqual(changed.learned_word_ids, []);
      assert.deepEqual(changed.needs_learning_word_ids, [entry.word_id]);
    });

    test("უცნობი source 400-ს აბრუნებს", async () => {
      assert.equal((await readStatus(owner, "users")).status, 400);
    });

    test("INTEGER ზღვარზე დიდი word_id 500-ს არ იწვევს", async () => {
      const saved = await saveStatus(owner, {
        learned_words: [{ word_id: 9999999999, source: "public" }],
      });
      assert.equal(saved.status, 200);
      assert.equal(saved.json.upserted_count, 0);
    });
  });

  describe("პირადი სიტყვები", () => {
    test("დამატება, რედაქტირება და წაშლა", async () => {
      const created = await app.request("POST", "/api/private-words", { user: owner, body: { word: "crud", definition: "d" } });
      assert.equal(created.status, 201);
      const path = `/api/private-words/${created.json.data.id}`;

      const updated = await app.request("PUT", path, { user: owner, body: { word: "crud-2", definition: "d2" } });
      assert.equal(updated.status, 200);
      assert.equal(updated.json.data.word, "crud-2");

      assert.equal((await app.request("DELETE", path, { user: owner })).status, 200);
      assert.equal((await app.request("DELETE", path, { user: owner })).status, 404);
    });

    test("სხვისი სიტყვა არ ჩანს, არ იცვლება და არ იშლება", async () => {
      const id = await addPrivateWord(stranger, "secret-3");
      const path = `/api/private-words/${id}`;
      assert.doesNotMatch((await app.request("GET", "/api/private-words", { user: owner })).text, /secret-3/);
      assert.equal((await app.request("PUT", path, { user: owner, body: { word: "x", definition: "x" } })).status, 404);
      assert.equal((await app.request("DELETE", path, { user: owner })).status, 404);

      const { rows } = await app.db.query("SELECT word FROM private_words WHERE id = $1", [id]);
      assert.equal(rows[0].word, "secret-3");
    });

    test("contributor უფლების გარეშე 403 ბრუნდება", async () => {
      const reader = await app.createUser("reader", { isPrivateContributor: false });
      assert.equal((await app.request("GET", "/api/private-words", { user: reader })).status, 403);
    });

    test("არავალიდური ენის კოდი 400-ს აბრუნებს", async () => {
      const res = await app.request("POST", "/api/private-words", {
        user: owner,
        body: { word: "bad-lang", definition: "d", language: "INVALID LANG!" },
      });
      assert.equal(res.status, 400);
    });

    test("INTEGER ზღვარზე დიდი id 400-ს აბრუნებს", async () => {
      assert.equal(
        (await app.request("PUT", "/api/private-words/9999999999", { user: owner, body: { word: "a", definition: "b" } })).status,
        400,
      );
      assert.equal((await app.request("DELETE", "/api/private-words/9999999999", { user: owner })).status, 400);
    });
  });

  describe("ლექსიკონის სიტყვები", () => {
    test("წაშლისას სიტყვის სტატუსიც იშლება", async () => {
      const id = await addVocabularyWord(owner, "to-delete-voc");
      await saveStatus(owner, { learned_words: [{ word_id: id, source: "vocabulary" }] });
      assert.deepEqual((await readStatus(owner, "vocabulary")).json.learned_word_ids, [id]);

      assert.equal((await app.request("DELETE", `/api/vocabulary-words/${id}`, { user: owner })).status, 200);
      const { rowCount } = await app.db.query(
        "SELECT 1 FROM user_word_status WHERE user_id = $1 AND source = 'vocabulary' AND word_id = $2",
        [owner.id, id],
      );
      assert.equal(rowCount, 0);
    });
  });

  describe("ლექსიკონებში ძებნა", () => {
    test("დამალულ ჩანაწერს მხოლოდ admin ხედავს", async () => {
      const admin = await app.createUser("lexicon-admin", { role: "admin" });
      await app.db.query(
        "INSERT INTO lexicons (text, lexicon_name, show_to_users) VALUES ('ცხენი ხილული', 'ა', true), ('ცხენი დამალული', 'ა', false)",
      );
      const path = `/api/lexicons/search?q=${encodeURIComponent("ცხენი")}`;
      assert.deepEqual((await app.request("GET", path)).json.rows.map((row) => row.text), ["ცხენი ხილული"]);
      assert.equal((await app.request("GET", `${path}&fromAdmin=true`, { user: owner })).json.count, 1);
      assert.equal((await app.request("GET", `${path}&fromAdmin=true`, { user: admin })).json.count, 2);
    });

    test("editor-ს შეუძლია ლექსიკონის მასიური დამატება, ჩვეულებრივ მომხმარებელს — არა", async () => {
      const editor = await app.createUser("lexicon-editor", { role: "editor" });
      const body = { rows: [{ text: "რედაქტორის ჩანაწერი", lexicon_name: "ტესტი" }] };
      assert.equal((await app.request("POST", "/api/lexicons/bulk", { user: owner, body })).status, 403);
      const added = await app.request("POST", "/api/lexicons/bulk", { user: editor, body });
      assert.equal(added.status, 201);
      assert.equal(added.json.inserted, 1);
    });

    test("PATCH /api/lexicons/:id არასწორ id-ზე 400-ს აბრუნებს", async () => {
      const admin = await app.createUser("lexicon-patch-admin", { role: "admin" });
      for (const badId of ["not-a-number", "1abc", "9999999999"]) {
        const res = await app.request("PATCH", `/api/lexicons/${badId}`, {
          user: admin,
          body: { show_to_users: false },
        });
        assert.equal(res.status, 400, badId);
      }
    });

    test("ძებნაში % და _ სიმბოლოები wildcard-ად არ მოქმედებს", async () => {
      const wildcard = await app.request("GET", `/api/lexicons/search?q=${encodeURIComponent("%")}`, { ip: "10.3.0.1" });
      assert.equal(wildcard.status, 200);
      assert.equal(wildcard.json.count, 0);

      const tooLong = await app.request("GET", `/api/lexicons/search?q=${"ა".repeat(201)}`, { ip: "10.3.0.1" });
      assert.equal(tooLong.status, 400);
    });

    test("ძებნის rate limit წუთში მე-61 მოთხოვნას ბლოკავს, სხვა IP-ს — არა", async () => {
      for (let i = 1; i <= 60; i += 1) {
        const res = await app.request("GET", `/api/lexicons/search?q=${encodeURIComponent("ცხენი")}`, { ip: "10.3.1.1" });
        assert.equal(res.status, 200, `მოთხოვნა ${i}`);
      }
      const blocked = await app.request("GET", `/api/lexicons/search?q=${encodeURIComponent("ცხენი")}`, { ip: "10.3.1.1" });
      assert.equal(blocked.status, 429);

      const otherIp = await app.request("GET", `/api/lexicons/search?q=${encodeURIComponent("ცხენი")}`, { ip: "10.3.1.2" });
      assert.equal(otherIp.status, 200);
    });

    test("bulk ლექსიკონის დამატება 20000-ზე მეტ ჩანაწერზე 400-ს აბრუნებს", async () => {
      const editor = await app.createUser("lexicon-bulk-cap", { role: "editor" });
      const rows = Array.from({ length: 20001 }, () => ({ text: "ა", lexicon_name: "ბ" }));
      const res = await app.request("POST", "/api/lexicons/bulk", { user: editor, body: { rows } });
      assert.equal(res.status, 400);
    });
  });
});

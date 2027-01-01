// სერვერი არასწორმა მოთხოვნამ ან ბაზის შეფერხებამ არ უნდა გათიშოს.
import assert from "node:assert/strict";
import { after, afterEach, before, describe, test } from "node:test";
import { startApp, wait } from "./helpers.js";

// before/after საერთო describe-ში უნდა იყოს: ფაილის დონეზე Node 20 before-ს არ ელოდება.
describe("მდგრადობა", () => {
  let app;
  let admin;
  before(async () => {
    app = await startApp();
    admin = await app.createUser("admin", { role: "admin" });
  });
  after(() => app?.stop());

  // ყოველი ტესტის შემდეგ იგივე პროცესი ისევ უნდა პასუხობდეს.
  afterEach(async () => {
    assert.ok(app.isRunning(), "სერვერის პროცესი გაითიშა");
    assert.equal((await app.request("GET", "/health")).status, 200);
  });

  const WORD = { word: "w", definition: "d", language: "english", part_of_speech: "noun" };
  const BROKEN = { toString: 1 };

  describe("bulk მოთხოვნები", () => {
    for (const path of ["/api/private-words/bulk", "/api/vocabulary-words/bulk"]) {
      test(`${path}: ცარიელი ტეგი გამოიტოვება`, async () => {
        const response = await app.request("POST", path, { user: admin, body: { rows: [{ ...WORD, tags: [null, " ok ", "ok"] }] } });
        assert.equal(response.status, 201);
        assert.equal(response.json.inserted, 1);
        const table = path.includes("private") ? "private_words" : "vocabulary_words";
        const { rows } = await app.db.query(`SELECT tags FROM ${table} WHERE word = 'w'`);
        assert.deepEqual(rows[0].tags, ["ok"]);
      });
    }

    for (const path of ["/api/private-words/bulk", "/api/vocabulary-words/bulk", "/api/texts/bulk", "/api/lexicons/bulk"]) {
      test(`${path}: დაზიანებული ობიექტი შეცდომას აბრუნებს`, async () => {
        const row = { ...WORD, word: BROKEN, title: BROKEN, text: BROKEN, lexicon_name: "ა" };
        const response = await app.request("POST", path, { user: admin, body: { rows: [row] } });
        assert.ok(response.status >= 400, `სტატუსი ${response.status}`);
        assert.doesNotMatch(response.text, /toString|stack|\.js/);
      });

      test(`${path}: rows-ის გარეშე 400 ბრუნდება`, async () => {
        assert.equal((await app.request("POST", path, { user: admin, body: {} })).status, 400);
      });
    }

    test("ერთი არასწორი ჩანაწერი მთელ მოთხოვნას აჩერებს", async () => {
      const body = { rows: [{ ...WORD, word: "good" }, { ...WORD, word: "" }] };
      const response = await app.request("POST", "/api/private-words/bulk", { user: admin, body });
      assert.equal(response.status, 400);
      assert.equal(response.json.errors[0].row, 2);
      assert.equal((await app.db.query("SELECT 1 FROM private_words WHERE word = 'good'")).rowCount, 0);
    });
  });

  describe("მოთხოვნის წაკითხვა", () => {
    test("პასუხებში უსაფრთხოების სათაურებია და X-Powered-By დამალულია", async () => {
      const res = await app.request("GET", "/health");
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("x-powered-by"), null);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      assert.equal(res.headers.get("x-frame-options"), "DENY");
      assert.equal(res.headers.get("referrer-policy"), "no-referrer");
    });

    test("დაზიანებული JSON 400-ს აბრუნებს", async () => {
      assert.equal((await app.request("POST", "/api/auth/logout", { raw: '{"a":' })).status, 400);
    });

    test("10 MB-ზე დიდი მოთხოვნა 413-ს აბრუნებს", async () => {
      const raw = JSON.stringify({ text: "a".repeat(10.5 * 1024 * 1024) });
      assert.equal((await app.request("POST", "/api/auth/logout", { raw })).status, 413);
    });
  });

  describe("ბაზის შეფერხება", () => {
    const disconnectAll = () =>
      app.admin.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1", [app.database]);

    test("ბაზის გათიშვისას 503 ბრუნდება, დაბრუნებისას სერვერი აღდგება", async () => {
      await app.admin.query(`ALTER DATABASE ${app.database} ALLOW_CONNECTIONS false`);
      try {
        await disconnectAll();
        await wait(300);
        assert.ok(app.isRunning(), "სერვერის პროცესი გაითიშა");
        assert.equal((await app.request("GET", "/health")).status, 503);
      } finally {
        await app.admin.query(`ALTER DATABASE ${app.database} ALLOW_CONNECTIONS true`);
      }
      assert.equal((await app.request("GET", "/health")).status, 200);
    });

    test("ტრანზაქციის შუაში გაწყვეტილი კავშირი 500-ს აბრუნებს", async () => {
      const { rows } = await app.db.query("INSERT INTO words (the_word, translation) VALUES ('locked', 'x') RETURNING id");
      const lock = await app.db.connect();
      lock.on("error", () => {});
      try {
        await lock.query("BEGIN; LOCK TABLE user_word_status IN ACCESS EXCLUSIVE MODE");
        const pending = app.request("POST", "/api/results/word-status", {
          user: admin,
          body: { learned_words: [{ word_id: rows[0].id, source: "public" }] },
        });

        // ველოდებით, სანამ მოთხოვნა დაბლოკილ ცხრილამდე მივა, და მხოლოდ მის კავშირს ვწყვეტთ.
        let terminated = 0;
        for (let attempt = 0; attempt < 50 && !terminated; attempt += 1) {
          await wait(50);
          const result = await app.admin.query(
            `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
             WHERE datname = $1 AND wait_event_type = 'Lock' AND query LIKE 'WITH input_rows%'`,
            [app.database],
          );
          terminated = result.rowCount;
        }
        assert.equal(terminated, 1);
        assert.equal((await pending).status, 500);
      } finally {
        await lock.query("ROLLBACK");
        lock.release();
      }
    });

    test("ერთდროული ჩაწერის შემდეგ კავშირები თავისუფლდება", async () => {
      const { rows } = await app.db.query("INSERT INTO words (the_word, translation) VALUES ('parallel', 'x') RETURNING id");
      const body = { learned_words: [{ word_id: rows[0].id, source: "public" }] };
      const responses = await Promise.all(
        Array.from({ length: 25 }, () => app.request("POST", "/api/results/word-status", { user: admin, body })),
      );
      assert.ok(responses.every((response) => response.status === 200));
    });
  });
});

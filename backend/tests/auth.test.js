import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { startApp } from "./helpers.js";

// before/after საერთო describe-ში უნდა იყოს: ფაილის დონეზე Node 20 before-ს არ ელოდება.
describe("ავტორიზაცია", () => {
  let app;
  before(async () => {
    app = await startApp();
  });
  after(() => app?.stop());

  const register = (body, ip) => app.request("POST", "/api/auth/register", { body, ip });
  const login = (body, ip) => app.request("POST", "/api/auth/login", { body, ip });

  describe("რეგისტრაცია", () => {
    test("სწორი მონაცემით მომხმარებელი იქმნება და შედის", async () => {
      const created = await register({ username: "nino", email: "nino@example.com", password: "პაროლი12" }, "10.1.0.1");
      assert.equal(created.status, 201);
      assert.doesNotMatch(created.text, /password|\$2b\$/);

      const session = await login({ email: "nino@example.com", password: "პაროლი12" }, "10.1.0.1");
      assert.equal(session.status, 200);
      assert.equal(session.json.password, undefined);
      const cookie = session.headers.get("set-cookie");
      assert.match(cookie, /accessToken=/);
      assert.match(cookie, /HttpOnly/i);
      assert.match(cookie, /Secure/i);
    });

    test("8 სიმბოლოზე მოკლე პაროლი უარყოფილია", async () => {
      const response = await register({ username: "short", email: "short@example.com", password: "1234567" }, "10.1.0.2");
      assert.equal(response.status, 400);
      const { rowCount } = await app.db.query("SELECT 1 FROM users WHERE username = 'short'");
      assert.equal(rowCount, 0);
    });

    test("პაროლი სტრიქონი უნდა იყოს", async () => {
      const password = ["a", "b", "c", "d", "e", "f", "g", "h"];
      const response = await register({ username: "array", email: "array@example.com", password }, "10.1.0.3");
      assert.equal(response.status, 400);
    });

    test("მხოლოდ ცარიელი სიმბოლოებით შევსებული ველები უარყოფილია", async () => {
      const response = await register({ username: "   ", email: "   ", password: "password123" }, "10.1.0.5");
      assert.equal(response.status, 400);
    });

    test("იგივე email მეორედ არ რეგისტრირდება", async () => {
      const user = await app.createUser("taken");
      const response = await register({ username: "other", email: user.email, password: "12345678" }, "10.1.0.4");
      assert.equal(response.status, 409);
    });

    test("ერთი მისამართიდან მე-11 ცდა იბლოკება, სხვა მისამართი — არა", async () => {
      for (let attempt = 1; attempt <= 10; attempt += 1) {
        const response = await register({}, "10.1.1.1");
        assert.equal(response.status, 400, `ცდა ${attempt}`);
      }
      assert.equal((await register({}, "10.1.1.1")).status, 429);
      assert.equal((await register({}, "10.1.1.2")).status, 400);
    });
  });

  describe("შესვლა", () => {
    test("არასწორ პაროლსა და უცნობ email-ს ერთნაირი პასუხი აქვს", async () => {
      const user = await app.createUser("same-answer");
      const wrongPassword = await login({ email: user.email, password: "wrong" }, "10.2.0.1");
      const unknownEmail = await login({ email: "nobody@example.com", password: "wrong" }, "10.2.0.1");
      assert.equal(wrongPassword.status, 401);
      assert.equal(unknownEmail.status, 401);
      assert.deepEqual(wrongPassword.json, unknownEmail.json);
    });

    test("ძველი მომხმარებელი მოკლე პაროლით შედის და მისი სუსტი hash ახლდება", async () => {
      const user = await app.createUser("old-user", { password: "abc" });
      assert.equal((await login({ email: user.email, password: "abc" }, "10.2.0.2")).status, 200);
      const { rows } = await app.db.query("SELECT password FROM users WHERE id = $1", [user.id]);
      assert.match(rows[0].password, /^\$2b\$12\$/);
    });

    test("გათიშული მომხმარებელი ვერ შედის და მისი token აღარ მოქმედებს", async () => {
      const user = await app.createUser("inactive", { isActive: false });
      assert.equal((await login({ email: user.email, password: user.password }, "10.2.0.3")).status, 403);
      assert.equal((await app.request("GET", "/api/auth/me", { user })).status, 403);
    });

    test("არასტრიქონი პაროლი 401-ს აბრუნებს და არა 500-ს", async () => {
      const user = await app.createUser("non-string-pass");
      const response = await login({ email: user.email, password: ["wrong"] }, "10.2.0.4");
      assert.equal(response.status, 401);
    });

    test("ერთი მისამართიდან მე-6 ცდა იბლოკება, სხვა მისამართი — არა", async () => {
      for (let attempt = 1; attempt <= 5; attempt += 1) {
        assert.equal((await login({}, "10.2.1.1")).status, 401, `ცდა ${attempt}`);
      }
      assert.equal((await login({}, "10.2.1.1")).status, 429);
      assert.equal((await login({}, "10.2.1.2")).status, 401);
    });

    test("გასვლა auth_log-ში user_id-სა და email-ს ინახავს, სტუმარზეც 200-ს აბრუნებს", async () => {
      const user = await app.createUser("logout-user");
      assert.equal((await app.request("POST", "/api/auth/logout", { user })).status, 200);
      const { rows } = await app.db.query(
        "SELECT user_id, email FROM auth_log WHERE event_type = 'logout' AND user_id = $1",
        [user.id],
      );
      assert.equal(rows.length, 1);
      assert.equal(rows[0].email, user.email);

      assert.equal((await app.request("POST", "/api/auth/logout")).status, 200);
    });
  });

  describe("უფლებები", () => {
    test("დაცული მისამართები შესვლის გარეშე 401-ს აბრუნებს", async () => {
      const paths = [
        "/api/auth/me",
        "/api/auth/users",
        "/api/private-words",
        "/api/vocabulary-words",
        "/api/texts",
        "/api/results/word-status?source=private",
      ];
      for (const path of paths) {
        assert.equal((await app.request("GET", path)).status, 401, path);
        assert.equal((await app.request("GET", path, { user: { token: "fake" } })).status, 401, `${path} ყალბი token-ით`);
      }
    });

    test("მომხმარებლების სიას მხოლოდ admin ხედავს, პაროლების გარეშე", async () => {
      const user = await app.createUser("plain");
      const admin = await app.createUser("boss", { role: "admin" });
      assert.equal((await app.request("GET", "/api/auth/users", { user })).status, 403);

      const list = await app.request("GET", "/api/auth/users", { user: admin });
      assert.equal(list.status, 200);
      assert.ok(list.json.some((row) => row.username === "plain"));
      assert.ok(list.json.every((row) => row.password === undefined));
    });

    test("მომხმარებელი საკუთარ თავს admin-ად ვერ აქცევს", async () => {
      const user = await app.createUser("climber");
      const response = await app.request("PATCH", `/api/auth/users/${user.id}/permissions`, { user, body: { role: "admin" } });
      assert.equal(response.status, 403);
      const { rows } = await app.db.query("SELECT role FROM users WHERE id = $1", [user.id]);
      assert.equal(rows[0].role, "user");
    });

    test("უფლებების განახლება არაბულეან ველზე 400-ს აბრუნებს", async () => {
      const admin = await app.createUser("perm-admin", { role: "admin" });
      const target = await app.createUser("perm-target");
      const badActive = await app.request("PATCH", `/api/auth/users/${target.id}/permissions`, {
        user: admin,
        body: { is_active: "yes" },
      });
      assert.equal(badActive.status, 400);

      const badContrib = await app.request("PATCH", `/api/auth/users/${target.id}/permissions`, {
        user: admin,
        body: { is_private_contributor: 1 },
      });
      assert.equal(badContrib.status, 400);

      for (const badId of ["1abc", "9999999999"]) {
        const res = await app.request("PATCH", `/api/auth/users/${badId}/permissions`, {
          user: admin,
          body: { is_active: false },
        });
        assert.equal(res.status, 400, badId);
      }
    });
  });
});

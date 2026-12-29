// ტესტების საერთო ნაწილი: დროებითი ბაზა, ნამდვილი server.js ცალკე პროცესად და HTTP მოთხოვნები.
//
// ყოველი ტესტ-ფაილი საკუთარ ბაზას ქმნის (dashni_test_<pid>_<შემთხვევითი>) და ბოლოს შლის.
// სახელი აქ იქმნება და გარედან არ მოდის, ამიტომ ტესტი dev ან production ბაზას ვერ შეეხება.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import pg from "pg";

const BACKEND_DIR = fileURLToPath(new URL("..", import.meta.url));
const SCHEMA_FILE = fileURLToPath(new URL("../migrations/create_tables.sql", import.meta.url));
const JWT_KEY = "test-only-key";
const START_TIMEOUT_MS = 15000;

// ლოკალურად PostgreSQL-ის პაროლი .env-იდან მოდის, CI-ში — გარემოს ცვლადებიდან.
dotenv.config({ path: `${BACKEND_DIR}/.env` });

const connection = {
  host: process.env.PG_HOST || "localhost",
  port: Number(process.env.PG_PORT || 5432),
  user: process.env.PG_USER || "postgres",
  password: process.env.PG_PASSWORD,
};

const createPool = (database) => {
  const pool = new pg.Pool({ ...connection, database });
  // ტესტები კავშირებს განზრახ წყვეტს; ამან თვითონ ტესტი არ უნდა ჩააგდოს.
  pool.on("error", () => {});
  return pool;
};

const findFreePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const startApp = async () => {
  const database = `dashni_test_${process.pid}_${randomBytes(4).toString("hex")}`;
  const admin = createPool("postgres");
  let db;
  let server;

  const stop = async () => {
    if (server && server.exitCode === null && server.signalCode === null) {
      const exited = new Promise((resolve) => server.once("exit", resolve));
      server.kill();
      await exited;
    }
    await db?.end();
    await admin.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
    await admin.end();
  };

  try {
    await admin.query(`CREATE DATABASE ${database}`);
    db = createPool(database);
    await db.query(await readFile(SCHEMA_FILE, "utf8"));

    const port = await findFreePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    let log = "";
    server = spawn(process.execPath, ["server.js"], {
      cwd: BACKEND_DIR,
      env: {
        ...process.env,
        PG_HOST: connection.host,
        PG_PORT: String(connection.port),
        PG_USER: connection.user,
        PG_PASSWORD: connection.password ?? "",
        PG_DATABASE: database,
        PORT: String(port),
        JWT_KEY,
        NODE_ENV: "production",
      },
    });
    process.once("exit", () => server.kill());
    server.stdout.on("data", (chunk) => (log += chunk));
    server.stderr.on("data", (chunk) => (log += chunk));

    const isRunning = () => server.exitCode === null && server.signalCode === null;

    // user — createUser-ის შედეგი; ip — მისამართი, რომელსაც ლიმიტი ითვლის; raw — body დამუშავების გარეშე.
    const request = async (method, path, { user, body, raw, ip, headers = {} } = {}) => {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          ...(body !== undefined || raw !== undefined ? { "content-type": "application/json" } : {}),
          ...(user ? { cookie: `accessToken=${user.token}` } : {}),
          ...(ip ? { "x-forwarded-for": ip } : {}),
          ...headers,
        },
        body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
      });
      const text = await response.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        // პასუხი JSON არ არის; ტესტი text-ს ნახავს.
      }
      return { status: response.status, headers: response.headers, text, json };
    };

    // მომხმარებელი პირდაპირ ბაზაში იწერება, რომ რეგისტრაციის ლიმიტი არ დაიხარჯოს.
    const createUser = async (username, { role = "user", isPrivateContributor = true, isActive = true, password = "password" } = {}) => {
      const { rows } = await db.query(
        `INSERT INTO users (username, email, password, role, is_private_contributor, is_active)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, uuid, email`,
        [username, `${username}@example.com`, await bcrypt.hash(password, 4), role, isPrivateContributor, isActive],
      );
      return { ...rows[0], password, token: jwt.sign({ uuid: rows[0].uuid }, JWT_KEY, { expiresIn: "1h" }) };
    };

    const deadline = Date.now() + START_TIMEOUT_MS;
    for (;;) {
      if (!isRunning()) throw new Error(`სერვერი ვერ ჩაირთო:\n${log}`);
      const health = await request("GET", "/health").catch(() => null);
      if (health?.status === 200) break;
      if (Date.now() > deadline) throw new Error(`სერვერი დროულად არ ჩაირთო:\n${log}`);
      await wait(100);
    }

    return { admin, database, db, request, createUser, isRunning, stop };
  } catch (err) {
    await stop();
    throw err;
  }
};

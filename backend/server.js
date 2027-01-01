import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import pg from "pg";
import authRoute from "./routes/auth.route.js";
import audioRoute from "./routes/audio.route.js";
import resultsRoute from "./routes/results.route.js";
import lexiconsRoute from "./routes/lexicons.route.js";
import privateWordsRoute from "./routes/privateWords.route.js";
import vocabularyWordsRoute from "./routes/vocabularyWords.route.js";
import textsRoute from "./routes/texts.route.js";

const app = express();
dotenv.config();

// Express-ის ვერსია პასუხის სათაურებში არ გამჟღავნდეს.
app.disable("x-powered-by");
app.set('trust proxy', 1);

const { Pool } = pg;

// PostgreSQL connection
export const pool = new Pool({
  user: process.env.PG_USER || 'postgres',
  host: process.env.PG_HOST || 'localhost',
  database: process.env.PG_DATABASE || 'dashni_db',
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT || 5432,
});

// კავშირის გაწყვეტა (მაგ. ბაზის გადატვირთვა) "error" მოვლენად მოდის და დამმუშავებლის გარეშე პროცესს თიშავს.
// pool-ის დამმუშავებელი თავისუფალ კავშირებს ფარავს, client-ის კი — გამოყენებაში მყოფს.
pool.on('error', (err) => console.error('PostgreSQL connection lost:', err.message));
pool.on('connect', (client) => client.on('error', () => {}));

// Test database connection
pool.query('SELECT 1')
  .then(() => console.log('Connected to PostgreSQL!'))
  .catch(err => console.error('PostgreSQL connection error:', err));

// ALLOWED_ORIGINS შეიძლება იყოს მძიმით გამოყოფილი სია (მაგ. "http://localhost:5173,https://staging.dosh.ge").
const allowedOrigins = [
  ...new Set([
    ...(process.env.ALLOWED_ORIGINS || "http://localhost:5173")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    "https://dashni.dosh.ge",
  ]),
];

// უსაფრთხოების საბაზისო HTTP სათაურები API-ს ყველა პასუხზე.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  next();
});

// Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoute);
app.use("/api/audio", audioRoute);
app.use("/api/results", resultsRoute);
app.use("/api/lexicons", lexiconsRoute);
app.use("/api/private-words", privateWordsRoute);
app.use("/api/vocabulary-words", vocabularyWordsRoute);
app.use("/api/texts", textsRoute);

// Healthcheck route (simple DB + server check)
app.get("/health", async (req, res) => {
  try {
    await pool.query('SELECT 1'); // DB check
    res.status(200).json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "fail", db: "fail" });
  }
});

// Error handler
//
// შეგნებულად "development"-ზეა შემოწმება და არა "production"-ზე: თუ NODE_ENV
// საერთოდ არ არის დაყენებული, დეტალები ავტომატურად იმალება. პირიქით რომ იყოს,
// დაყენების დავიწყება მგრძნობიარე ინფორმაციას გარეთ გაიტანდა.
const isDevelopment = process.env.NODE_ENV === "development";

app.use((err, req, res, next) => {
  const errorStatus = err.status || 500;

  // სრული შეცდომა ყოველთვის რჩება სერვერის ლოგში.
  console.error(`[${req.method} ${req.path}]`, err);

  // 500-ის ტექსტი შეიძლება შიდა დეტალებს შეიცავდეს (მაგ. PostgreSQL-ის
  // შეცდომას), ამიტომ გარეთ ზოგადით ჩანაცვლდება. შეგნებულად დაბრუნებული
  // 4xx შეტყობინებები მომხმარებლისთვისაა და უცვლელი რჩება.
  const errorMessage = errorStatus >= 500 && !isDevelopment
    ? "სერვერის შეცდომა"
    : (err.message || "Something went wrong!");

  return res.status(errorStatus).json({
    success: false,
    status: errorStatus,
    message: errorMessage,
    // stack მხოლოდ development-ში — თორემ სერვერის შიდა სტრუქტურა გარეთ გადის.
    ...(isDevelopment ? { stack: err.stack } : {}),
  });
});

const PORT = process.env.PORT || 8800;

app.listen(PORT, () => {
  console.log(`Backend server is running on port ${PORT}!`);
});

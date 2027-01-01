import express from "express";
import rateLimit from "express-rate-limit";
import { bulkInsertLexicons, searchLexicons, updateLexiconShowToUsers } from "../controllers/lexicons.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requireEditor, requireAdmin, checkAuth } from "../middleware/auth.middleware.js";
import { logSecurity } from "../services/securityLog.service.js";

const router = express.Router();

// საჯარო ძებნა ბაზაში ეძებს და ლოგს წერს — ლიმიტი იცავს ბაზას ავტომატური გადატვირთვისგან.
const lexiconSearchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 წუთი
  max: 60, // მაქს 60 ძებნა წუთში ერთი IP-დან
  handler: async (req, res) => {
    await logSecurity("rate_limited", "medium", {
      ip: req.ip,
      userAgent: req.headers["user-agent"],
      metadata: { path: req.originalUrl },
    });
    res.status(429).json({ message: "ძალიან ბევრი ძებნის მოთხოვნა, სცადე ერთ წუთში" });
  },
});

// POST /lexicons/bulk — editor ან admin (requireEditor ორივეს უშვებს)
router.post("/bulk", requireAuth, requireEditor, asyncHandler(bulkInsertLexicons));
router.get("/search", lexiconSearchLimiter, checkAuth, searchLexicons);

// PATCH /lexicons/:id — მხოლოდ admin-ს შეუძლია შეცვალოს show_to_users
router.patch(
	"/:id",
	requireAuth,
	requireAdmin,
	updateLexiconShowToUsers
);

export default router;

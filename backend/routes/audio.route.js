import express from "express";
import rateLimit from "express-rate-limit";
import {
	getAudioData,
	updateAudioSegmentText,
	updateWordEntry,
} from "../controllers/audio.controller.js";
import { checkAuth, requireAuth, requireEditor } from "../middleware/auth.middleware.js";
import { logSecurity } from "../services/securityLog.service.js";

const router = express.Router();

// საჯარო GET /api/audio ყოველ ჯერზე ბაზიდან კითხულობს და ლოგს წერს — ლიმიტი გადაჭარბებულ ავტომატურ მოთხოვნებს აჩერებს.
const audioReadLimiter = rateLimit({
	windowMs: 60 * 1000, // 1 წუთი
	max: 120, // მაქს 120 მოთხოვნა წუთში ერთი IP-დან
	handler: async (req, res) => {
		await logSecurity("rate_limited", "low", {
			ip: req.ip,
			userAgent: req.headers["user-agent"],
			metadata: { path: req.originalUrl },
		});
		res.status(429).json({ message: "ძალიან ბევრი მოთხოვნა, სცადე ერთ წუთში" });
	},
});

router.get("/", audioReadLimiter, checkAuth, getAudioData);
router.put("/segments/:id", requireAuth, requireEditor, updateAudioSegmentText);
router.put("/words/:id", requireAuth, requireEditor, updateWordEntry);

export default router;
import express from "express";
import {
	deletePrivateWord,
	bulkUpsertPrivateWords,
	listPrivateWords,
	updatePrivateWord,
	upsertPrivateWord,
} from "../controllers/privateWords.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requirePrivateContributor } from "../middleware/auth.middleware.js";

const router = express.Router();

// private სიტყვების სია (მიმდინარე მომხმარებლის)
router.get("/", requireAuth, requirePrivateContributor, listPrivateWords);

// private სიტყვის დამატება/განახლება (private_contributor ან admin)
router.post("/", requireAuth, requirePrivateContributor, upsertPrivateWord);

router.post("/bulk", requireAuth, requirePrivateContributor, asyncHandler(bulkUpsertPrivateWords));

// private სიტყვის რედაქტირება
router.put("/:id", requireAuth, requirePrivateContributor, updatePrivateWord);

// private სიტყვის წაშლა
router.delete("/:id", requireAuth, requirePrivateContributor, deletePrivateWord);

export default router;

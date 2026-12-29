import express from "express";
import {
	bulkUpsertVocabularyWords,
	deleteVocabularyWord,
	listVocabularyWords,
	updateVocabularyWord,
	upsertVocabularyWord,
} from "../controllers/vocabularyWords.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requirePrivateContributor } from "../middleware/auth.middleware.js";

const router = express.Router();

// ლექსიკონის სიტყვების სია გვერდებად (მიმდინარე მომხმარებლის)
router.get("/", requireAuth, requirePrivateContributor, listVocabularyWords);

// ერთი სიტყვის დამატება/განახლება (private_contributor ან admin)
router.post("/", requireAuth, requirePrivateContributor, upsertVocabularyWord);

// მაქსიმუმ 1000 სიტყვის დამატება/განახლება ერთ ტრანზაქციაში
router.post("/bulk", requireAuth, requirePrivateContributor, asyncHandler(bulkUpsertVocabularyWords));

// სიტყვის რედაქტირება (მთელი ჩანაწერი)
router.put("/:id", requireAuth, requirePrivateContributor, updateVocabularyWord);

// სიტყვის წაშლა
router.delete("/:id", requireAuth, requirePrivateContributor, deleteVocabularyWord);

export default router;

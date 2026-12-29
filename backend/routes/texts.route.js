import express from "express";
import { bulkUpsertTexts, checkTexts, listTexts, listTextWords } from "../controllers/texts.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requirePrivateContributor } from "../middleware/auth.middleware.js";

const router = express.Router();

// ტექსტების სია გვერდებად (მიმდინარე მომხმარებლის)
router.get("/", requireAuth, requirePrivateContributor, listTexts);

// ერთი ტექსტი და მისი სიტყვები მომხმარებლის ლექსიკონიდან
router.get("/:id/words", requireAuth, requirePrivateContributor, listTextWords);

// მაქსიმუმ 1000 ტექსტის დამატება/განახლება ერთ ტრანზაქციაში (private_contributor ან admin)
router.post("/bulk", requireAuth, requirePrivateContributor, asyncHandler(bulkUpsertTexts));

// იგივე შემოწმება ჩაწერის გარეშე: შეცდომები და ლექსიკონში დაუმატებელი სიტყვები თითო ტექსტზე
router.post("/check", requireAuth, requirePrivateContributor, checkTexts);

export default router;

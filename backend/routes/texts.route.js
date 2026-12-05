import express from "express";
import { bulkUpsertTexts, listTexts } from "../controllers/texts.controller.js";
import { requireAuth, requirePrivateContributor } from "../middleware/auth.middleware.js";

const router = express.Router();

// ტექსტების სია გვერდებად (მიმდინარე მომხმარებლის)
router.get("/", requireAuth, requirePrivateContributor, listTexts);

// მაქსიმუმ 1000 ტექსტის დამატება/განახლება ერთ ტრანზაქციაში (private_contributor ან admin)
router.post("/bulk", requireAuth, requirePrivateContributor, bulkUpsertTexts);

export default router;

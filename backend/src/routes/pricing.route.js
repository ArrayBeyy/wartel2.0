import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import { getPricing, upsertPricing } from "../controllers/pricing.controller.js";

const router = express.Router();

router.get("/", authMiddleware, getPricing);
router.put("/:branchId", authMiddleware, upsertPricing);

export default router;

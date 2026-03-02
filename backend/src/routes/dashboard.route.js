import express from "express";
import { getSummary, getSalesDaily } from "../controllers/dashboard.controller.js";

const router = express.Router();

router.get("/summary", getSummary);
router.get("/sales-daily", getSalesDaily);

export default router;

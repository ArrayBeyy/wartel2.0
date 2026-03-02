import express from "express";
import { getTopUps, createTopUp } from "../controllers/topUp.controller.js";

const router = express.Router();

router.get("/", getTopUps);
router.post("/", createTopUp);

export default router;

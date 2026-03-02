import express from "express";
import {
  readVoucherRuntime,
  useVoucherRuntime,
  stopVoucherRuntime,
} from "../controllers/voucherRuntime.controller.js";

const router = express.Router();

/**
 * Android legacy endpoints:
 * POST /api/read/voucher
 * POST /api/use/voucher
 * POST /api/stop/voucher
 */
router.post("/read/voucher", readVoucherRuntime);
router.post("/use/voucher", useVoucherRuntime);
router.post("/stop/voucher", stopVoucherRuntime);

export default router;

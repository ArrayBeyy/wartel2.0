import express from "express";
import {
  getVouchers,
  getVoucherById,
  getVoucherByCode,
  createVoucher,
  updateVoucher,
  deleteVoucher,
} from "../controllers/voucher.controller.js";

const router = express.Router();

router.get("/", getVouchers);
router.get("/by-code/:code", getVoucherByCode);
router.get("/:id", getVoucherById);

router.post("/", createVoucher);
router.put("/:id", updateVoucher);
router.delete("/:id", deleteVoucher);

export default router;

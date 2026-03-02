import express from "express";
import {
  getPhoneNumbers,
  createPhoneNumber,
  updatePhoneNumber,
  deletePhoneNumber
} from "../controllers/phoneNumber.controller.js";

const router = express.Router();

router.get("/", getPhoneNumbers);
router.post("/", createPhoneNumber);
router.put("/:id", updatePhoneNumber);
router.delete("/:id", deletePhoneNumber);

export default router;

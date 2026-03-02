import express from "express";
import {
  getNamePhoneOwners,
  createNamePhoneOwner,
  updateNamePhoneOwner,
  deleteNamePhoneOwner,
} from "../controllers/namePhoneOwner.controller.js";

const router = express.Router();

router.get("/", getNamePhoneOwners);
router.post("/", createNamePhoneOwner);
router.put("/:id", updateNamePhoneOwner);
router.delete("/:id", deleteNamePhoneOwner);

export default router;

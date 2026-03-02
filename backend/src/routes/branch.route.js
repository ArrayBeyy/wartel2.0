import express from "express"
import authMiddleware from "../middleware/auth.middleware.js"
import {
  getBranches,
  getBranchById,
  createBranch,
  updateBranch,
  deleteBranch,
} from "../controllers/branch.controller.js"

const router = express.Router()

router.get("/", authMiddleware, getBranches)
router.get("/:id", authMiddleware, getBranchById)
router.post("/", authMiddleware, createBranch)
router.put("/:id", authMiddleware, updateBranch)
router.delete("/:id", authMiddleware, deleteBranch)

export default router

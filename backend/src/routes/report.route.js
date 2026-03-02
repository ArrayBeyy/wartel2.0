import express from "express";
import {
  getReports,
  exportReportsExcel,
  exportReportsPdf,
} from "../controllers/report.controller.js";

import  verifyToken  from "../middleware/auth.middleware.js"; // sesuaikan

const router = express.Router();
router.use(verifyToken);

router.get("/", getReports);
router.get("/export/excel", exportReportsExcel);
router.get("/export/pdf", exportReportsPdf);

export default router;

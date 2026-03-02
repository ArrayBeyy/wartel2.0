import pool from "../config/db.js";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

/**
 * Super Admin: role_id = 1
 */
function isSuperAdmin(req) {
  return Number(req.user?.role_id) === 1;
}

/**
 * FE akan kirim YYYY-MM-DD
 */
function parseDateParam(v) {
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return v; // keep string YYYY-MM-DD, query pakai ::date
}

/**
 * Fetch rows dengan:
 * - filter tanggal start/end
 * - search q
 * - pembatasan cabang untuk admin biasa
 */
async function fetchReportRows({ req, start, end, q }) {
  const params = [];
  let where = `WHERE 1=1`;

  // ====== Access Control (Point 3) ======
  if (!isSuperAdmin(req)) {
    // admin biasa harus punya branch_id
    if (!req.user?.branch_id) {
      // kalau ini terjadi: backend login kamu belum set branch_id di token/req.user
      throw new Error("Akun admin tidak memiliki branch_id. Pastikan token menyertakan branch_id.");
    }
    params.push(Number(req.user.branch_id));
    where += ` AND npo.branch_id = $${params.length}`;
  }
  // =====================================

  // filter tanggal (inclusive hari)
  if (start) {
    params.push(start);
    where += ` AND t.created_at >= $${params.length}::date`;
  }

  if (end) {
    params.push(end);
    where += ` AND t.created_at < ($${params.length}::date + INTERVAL '1 day')`;
  }

  // search
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    where += `
      AND (
        LOWER(npo.name) LIKE $${params.length}
        OR LOWER(v.code) LIKE $${params.length}
        OR LOWER(COALESCE(p.name, '')) LIKE $${params.length}
      )
    `;
  }

  const sql = `
    SELECT
      t.id,
      npo.name AS customer_name,
      COALESCE(p.name, '-') AS package_name,
      v.code AS voucher_code,

      ('TXV' || TO_CHAR(t.created_at, 'YYYYMMDDHH24MISS') || LPAD(t.id::text, 4, '0')) AS transaction_code,

      t.amount,
      t.minutes,
      t.created_at
    FROM top_ups t
    JOIN vouchers v ON v.id = t.voucher_id
    JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
    LEFT JOIN packages p ON p.id = t.package_id
    ${where}
    ORDER BY t.id DESC
  `;

  const { rows } = await pool.query(sql, params);
  return rows;
}

export const getReports = async (req, res) => {
  try {
    const start = parseDateParam(req.query.start);
    const end = parseDateParam(req.query.end);
    const q = (req.query.q || "").trim();

    const rows = await fetchReportRows({ req, start, end, q });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const exportReportsExcel = async (req, res) => {
  try {
    const start = parseDateParam(req.query.start);
    const end = parseDateParam(req.query.end);
    const q = (req.query.q || "").trim();

    const rows = await fetchReportRows({ req, start, end, q });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Laporan");

    ws.columns = [
      { header: "ID", key: "id", width: 8 },
      { header: "Nama Customer", key: "customer_name", width: 24 },
      { header: "Paket", key: "package_name", width: 18 },
      { header: "Code Voucher", key: "voucher_code", width: 14 },
      { header: "Code Transaksi", key: "transaction_code", width: 26 },
      { header: "Nominal", key: "amount", width: 14 },
      { header: "Durasi (menit)", key: "minutes", width: 14 },
      { header: "Tanggal", key: "created_at", width: 22 },
    ];

    rows.forEach((r) => {
      ws.addRow({
        ...r,
        created_at: new Date(r.created_at).toLocaleString("id-ID"),
      });
    });

    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];

    const filename = `laporan_${start || "all"}_${end || "all"}.xlsx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const exportReportsPdf = async (req, res) => {
  try {
    const start = parseDateParam(req.query.start);
    const end = parseDateParam(req.query.end);
    const q = (req.query.q || "").trim();

    const rows = await fetchReportRows({ req, start, end, q });

    const filename = `laporan_${start || "all"}_${end || "all"}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const doc = new PDFDocument({ size: "A4", margin: 30 });
    doc.pipe(res);

    doc.fontSize(16).text("Laporan Data", { align: "center" });
    doc.moveDown(0.5);

    doc.fontSize(10).text(
      `Periode: ${start || "-"} s/d ${end || "-"}    |    Total: ${rows.length} data`,
      { align: "center" }
    );

    if (!isSuperAdmin(req)) {
      doc.moveDown(0.3);
      doc.fontSize(9).text(`Cabang: ${req.user.branch_id}`, { align: "center" });
    }

    doc.moveDown(1);

    // Header table sederhana
    const startX = 30;
    let y = doc.y;

    const col = {
      id: startX,
      name: startX + 35,
      paket: startX + 170,
      voucher: startX + 285,
      trx: startX + 370,
    };

    // header row
    doc.fontSize(9).font("Helvetica-Bold");
    doc.text("ID", col.id, y);
    doc.text("Nama", col.name, y);
    doc.text("Paket", col.paket, y);
    doc.text("Voucher", col.voucher, y);
    doc.text("Transaksi", col.trx, y);

    doc.moveDown(0.5);
    y = doc.y;
    doc.font("Helvetica").fontSize(8);

    for (const r of rows) {
      if (y > 760) {
        doc.addPage();
        y = 40;

        // repeat header setiap page
        doc.fontSize(9).font("Helvetica-Bold");
        doc.text("ID", col.id, y);
        doc.text("Nama", col.name, y);
        doc.text("Paket", col.paket, y);
        doc.text("Voucher", col.voucher, y);
        doc.text("Transaksi", col.trx, y);

        doc.moveDown(0.5);
        y = doc.y;
        doc.font("Helvetica").fontSize(8);
      }

      doc.text(String(r.id), col.id, y, { width: 30 });
      doc.text(r.customer_name || "-", col.name, y, { width: 95 });
      doc.text(r.package_name || "-", col.paket, y, { width: 110 });
      doc.text(r.voucher_code || "-", col.voucher, y, { width: 80 });
      doc.text(r.transaction_code || "-", col.trx, y, { width: 170 });

      y += 14;
    }

    doc.end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

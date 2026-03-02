import pool from "../config/db.js";

/**
 * Generate kode voucher pendek (tanpa karakter yang rawan typo: I,O,1,0)
 */
function generateCode(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * GET /api/vouchers?q=
 * List voucher + owner name
 */
export const getVouchers = async (req, res) => {
  try {
    const q = (req.query.q || "").trim().toLowerCase();

    // kalau ada q -> filter by owner_name / code / id
    if (q) {
      const { rows } = await pool.query(
        `
        SELECT 
          v.id,
          v.code,
          v.name_phone_owner_id,
          npo.name AS owner_name,
          v.created_at
        FROM vouchers v
        JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
        WHERE 
          LOWER(npo.name) LIKE $1
          OR LOWER(v.code) LIKE $1
          OR CAST(v.id AS TEXT) LIKE $1
        ORDER BY v.id DESC
        `,
        [`%${q}%`]
      );
      return res.json(rows);
    }

    const { rows } = await pool.query(
      `
      SELECT 
        v.id,
        v.code,
        v.name_phone_owner_id,
        npo.name AS owner_name,
        v.created_at
      FROM vouchers v
      JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
      ORDER BY v.id DESC
      `
    );

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET /api/vouchers/:id
 * Detail voucher
 */
export const getVoucherById = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: "ID tidak valid" });
  }

  try {
    const { rows, rowCount } = await pool.query(
      `
      SELECT 
        v.id,
        v.code,
        v.name_phone_owner_id,
        npo.name AS owner_name,
        v.created_at
      FROM vouchers v
      JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
      WHERE v.id = $1
      `,
      [id]
    );

    if (!rowCount) return res.status(404).json({ message: "Voucher tidak ditemukan" });

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET /api/vouchers/by-code/:code
 * Dipakai untuk QR -> lookup owner/voucher
 */
export const getVoucherByCode = async (req, res) => {
  const code = (req.params.code || "").trim().toUpperCase();

  if (!code) return res.status(400).json({ message: "Code wajib diisi" });

  try {
    const { rows, rowCount } = await pool.query(
      `
      SELECT 
        v.id AS voucher_id,
        v.code,
        v.name_phone_owner_id AS owner_id,
        npo.name AS owner_name,
        v.created_at
      FROM vouchers v
      JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
      WHERE v.code = $1
      `,
      [code]
    );

    if (!rowCount) return res.status(404).json({ message: "Voucher tidak ditemukan" });

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * POST /api/vouchers
 * body: { name_phone_owner_id }
 * 1 owner = 1 voucher selamanya
 */
export const createVoucher = async (req, res) => {
  const ownerId = Number(req.body?.name_phone_owner_id);

  if (!Number.isInteger(ownerId)) {
    return res.status(400).json({ message: "name_phone_owner_id wajib diisi dan harus angka" });
  }

  try {
    // 1) Pastikan owner ada
    const ownerCheck = await pool.query(
      "SELECT id, name FROM name_phone_owners WHERE id = $1",
      [ownerId]
    );
    if (ownerCheck.rowCount === 0) {
      return res.status(404).json({ message: "Owner tidak ditemukan" });
    }

    // 2) Cek apakah owner sudah punya voucher
    const exists = await pool.query(
      "SELECT id, code FROM vouchers WHERE name_phone_owner_id = $1",
      [ownerId]
    );
    if (exists.rowCount > 0) {
      return res.status(409).json({
        message: "Voucher untuk owner ini sudah ada (1 ID hanya 1 voucher selamanya)",
        existing: exists.rows[0],
      });
    }

    // 3) Generate code unik (retry beberapa kali jika tabrakan)
    let code = "";
    for (let i = 0; i < 8; i++) {
      code = generateCode(6);
      const codeExists = await pool.query("SELECT 1 FROM vouchers WHERE code = $1", [code]);
      if (codeExists.rowCount === 0) break;

      if (i === 7) {
        return res.status(500).json({ message: "Gagal generate kode unik, coba lagi" });
      }
    }

    // 4) Insert (DB constraint unique tetap jadi lapis terakhir)
    const insert = await pool.query(
      `
      INSERT INTO vouchers (name_phone_owner_id, code)
      VALUES ($1, $2)
      RETURNING id, name_phone_owner_id, code, created_at
      `,
      [ownerId, code]
    );

    res.status(201).json({
      ...insert.rows[0],
      owner_name: ownerCheck.rows[0].name,
    });
  } catch (err) {
    // unique violation
    if (err.code === "23505") {
      return res.status(409).json({
        message: "Voucher untuk owner ini sudah ada / kode sudah dipakai",
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/**
 * PUT /api/vouchers/:id
 * (Opsional) ubah owner untuk voucher tertentu (biasanya jarang dipakai)
 * body: { name_phone_owner_id }
 *
 * Catatan: Karena constraint 1 owner = 1 voucher, pindah owner bisa conflict.
 */
export const updateVoucher = async (req, res) => {
  const id = Number(req.params.id);
  const ownerId = Number(req.body?.name_phone_owner_id);

  if (!Number.isInteger(id)) return res.status(400).json({ message: "ID tidak valid" });
  if (!Number.isInteger(ownerId)) {
    return res.status(400).json({ message: "name_phone_owner_id harus angka" });
  }

  try {
    // pastikan owner ada
    const ownerCheck = await pool.query(
      "SELECT id, name FROM name_phone_owners WHERE id = $1",
      [ownerId]
    );
    if (ownerCheck.rowCount === 0) {
      return res.status(404).json({ message: "Owner tidak ditemukan" });
    }

    const { rows, rowCount } = await pool.query(
      `
      UPDATE vouchers
      SET name_phone_owner_id = $1
      WHERE id = $2
      RETURNING id, name_phone_owner_id, code, created_at
      `,
      [ownerId, id]
    );

    if (!rowCount) return res.status(404).json({ message: "Voucher tidak ditemukan" });

    res.json({ ...rows[0], owner_name: ownerCheck.rows[0].name });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({
        message: "Owner tersebut sudah punya voucher (1 ID hanya 1 voucher)",
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/**
 * DELETE /api/vouchers/:id
 * Jika sudah ada top_ups -> biasanya tidak boleh delete (FK restrict)
 */
export const deleteVoucher = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) return res.status(400).json({ message: "ID tidak valid" });

  try {
    const result = await pool.query(`DELETE FROM vouchers WHERE id = $1`, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Voucher tidak ditemukan" });
    }

    res.json({ message: "Voucher berhasil dihapus" });
  } catch (err) {
    // FK violation (misal sudah dipakai di top_ups)
    if (err.code === "23503") {
      return res.status(409).json({
        message: "Tidak bisa hapus voucher: voucher masih dipakai (punya relasi top up / transaksi).",
      });
    }
    res.status(500).json({ message: err.message });
  }
};

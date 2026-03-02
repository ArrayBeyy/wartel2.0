import pool from "../config/db.js";

/**
 * GET /api/pricing  (alias juga /api/pricings)
 * - role_id = 1 (Super Admin): semua cabang (walau belum ada pricing -> price=0)
 * - selain itu (Admin Cabang): hanya cabang user (kalau belum ada pricing -> price=0)
 *
 * Return:
 * - Super Admin -> array rows [{branch_id, branch_name, price}]
 * - Admin Cabang -> array 1 row (biar kompatibel dengan FE lama)
 */
export const getPricing = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });

    const roleId = Number(req.user.role_id);

    // Ambil branch_id user dari DB (jangan percaya token sepenuhnya)
    const u = await pool.query("SELECT id, branch_id FROM users WHERE id = $1 LIMIT 1", [req.user.id]);
    if (u.rowCount === 0) return res.status(404).json({ message: "User tidak ditemukan" });

    const userBranchId = u.rows[0].branch_id;

    // SUPER ADMIN: semua cabang
    if (roleId === 1) {
      const r = await pool.query(`
        SELECT
          b.id AS branch_id,
          b.name AS branch_name,
          COALESCE(p.price, 0) AS price
        FROM branches b
        LEFT JOIN pricing p ON p.branch_id = b.id
        ORDER BY b.id ASC
      `);
      return res.json(r.rows);
    }

    // ADMIN CABANG: hanya cabang sendiri
    if (!userBranchId) {
      return res.status(400).json({ message: "Akun ini belum diset cabang (branch_id)." });
    }

    const r = await pool.query(
      `
      SELECT
        b.id AS branch_id,
        b.name AS branch_name,
        COALESCE(p.price, 0) AS price
      FROM branches b
      LEFT JOIN pricing p ON p.branch_id = b.id
      WHERE b.id = $1
      LIMIT 1
      `,
      [userBranchId]
    );

    // FE kamu sebelumnya expect array, jadi kita balikin array
    return res.json(r.rows);
  } catch (err) {
    console.error("getPricing error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

/**
 * PUT /api/pricing/:branchId  (alias juga /api/pricings/:branchId)
 * body: { price }
 * - Super Admin: boleh update semua
 * - Admin Cabang: hanya cabang sendiri
 *
 * Upsert ke tabel pricing (tanpa butuh UNIQUE constraint)
 */
export const upsertPricing = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });

    const roleId = Number(req.user.role_id);
    const branchId = Number(req.params.branchId);
    const priceNum = Number(req.body.price);

    if (!Number.isFinite(branchId) || branchId <= 0) {
      return res.status(400).json({ message: "branchId tidak valid" });
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      return res.status(400).json({ message: "Harga tidak valid" });
    }

    // Pastikan cabang ada
    const b = await pool.query("SELECT id FROM branches WHERE id = $1 LIMIT 1", [branchId]);
    if (b.rowCount === 0) return res.status(404).json({ message: "Cabang tidak ditemukan" });

    // Ambil branch_id user dari DB
    const u = await pool.query("SELECT branch_id FROM users WHERE id = $1 LIMIT 1", [req.user.id]);
    if (u.rowCount === 0) return res.status(404).json({ message: "User tidak ditemukan" });

    const userBranchId = Number(u.rows[0].branch_id);

    if (roleId !== 1) {
      if (!userBranchId) return res.status(400).json({ message: "Akun ini belum diset cabang (branch_id)." });
      if (branchId !== userBranchId) return res.status(403).json({ message: "Akses ditolak" });
    }

    // Upsert manual (tanpa UNIQUE constraint)
    const existing = await pool.query("SELECT id FROM pricing WHERE branch_id = $1 LIMIT 1", [branchId]);

    let result;
    if (existing.rowCount > 0) {
      result = await pool.query(
        `
        UPDATE pricing
        SET price = $1, updated_at = NOW()
        WHERE branch_id = $2
        RETURNING id, branch_id, price, created_at, updated_at
        `,
        [priceNum, branchId]
      );
    } else {
      result = await pool.query(
        `
        INSERT INTO pricing (price, branch_id, created_at, updated_at)
        VALUES ($1, $2, NOW(), NOW())
        RETURNING id, branch_id, price, created_at, updated_at
        `,
        [priceNum, branchId]
      );
    }

    return res.json({ message: "Harga berhasil disimpan", data: result.rows[0] });
  } catch (err) {
    console.error("upsertPricing error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

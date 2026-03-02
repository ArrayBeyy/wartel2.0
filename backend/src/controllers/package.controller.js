import pool from "../config/db.js";

const isSuperAdmin = (role_id) => Number(role_id) === 1;

/**
 * GET /api/packages
 * - Super Admin: semua paket + nama cabang
 * - Admin cabang: hanya paket cabangnya
 */
export const getAllPackages = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });

    // ambil branch user dari DB
    const u = await pool.query("SELECT branch_id FROM users WHERE id = $1 LIMIT 1", [req.user.id]);
    if (u.rowCount === 0) return res.status(404).json({ message: "User tidak ditemukan" });

    const branchId = u.rows[0].branch_id;

    if (isSuperAdmin(req.user.role_id)) {
      const r = await pool.query(`
        SELECT p.id, p.name, p.price, p.time, p.pricing_id, p.branch_id, b.name AS branch_name
        FROM packages p
        JOIN branches b ON b.id = p.branch_id
        ORDER BY p.id DESC
      `);
      return res.json(r.rows);
    }

    if (!branchId) return res.status(400).json({ message: "Akun ini belum diset cabang (branch_id)." });

    const r = await pool.query(
      `
      SELECT id, name, price, time, pricing_id, branch_id
      FROM packages
      WHERE branch_id = $1
      ORDER BY id DESC
      `,
      [branchId]
    );

    return res.json(r.rows);
  } catch (err) {
    console.error("getAllPackages error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

/**
 * GET /api/packages/:id
 */
export const getPackageById = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });

    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ message: "ID tidak valid" });

    const r = await pool.query("SELECT * FROM packages WHERE id = $1 LIMIT 1", [id]);
    if (r.rowCount === 0) return res.status(404).json({ message: "Paket tidak ditemukan" });

    return res.json(r.rows[0]);
  } catch (err) {
    console.error("getPackageById error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

/**
 * POST /api/packages
 * Body: { name, duration_minutes }
 * - Hanya Admin cabang (role_id != 1)
 * - price dihitung dari pricing.price per menit
 */
export const createPackage = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });

    if (isSuperAdmin(req.user.role_id)) {
      return res.status(403).json({ message: "Super Admin tidak boleh membuat paket" });
    }

    const name = String(req.body.name || "").trim();
    const durationMinutes = Number(req.body.duration_minutes);

    if (!name) return res.status(400).json({ message: "name wajib" });
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      return res.status(400).json({ message: "duration_minutes tidak valid" });
    }

    // ambil branch user
    const u = await pool.query("SELECT id, branch_id FROM users WHERE id = $1 LIMIT 1", [req.user.id]);
    if (u.rowCount === 0) return res.status(404).json({ message: "User tidak ditemukan" });

    const branchId = u.rows[0].branch_id;
    if (!branchId) return res.status(400).json({ message: "Akun ini belum diset cabang (branch_id)." });

    // ambil pricing cabang
    const pr = await pool.query("SELECT id, price FROM pricing WHERE branch_id = $1 LIMIT 1", [branchId]);
    if (pr.rowCount === 0) return res.status(400).json({ message: "Cabang belum punya penetapan harga (pricing)" });

    const pricingId = pr.rows[0].id;
    const pricePerMinute = Number(pr.rows[0].price);
    const totalPrice = durationMinutes * pricePerMinute;

    // interval: '<minutes> minutes'
    const timeInterval = `${durationMinutes} minutes`;

    const ins = await pool.query(
      `
      INSERT INTO packages (name, price, pricing_id, time, user_id, branch_id, created_at, updated_at)
      VALUES ($1, $2, $3, $4::interval, $5, $6, NOW(), NOW())
      RETURNING *
      `,
      [name, totalPrice, pricingId, timeInterval, req.user.id, branchId]
    );

    return res.status(201).json(ins.rows[0]);
  } catch (err) {
    console.error("createPackage error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

/**
 * PUT /api/packages/:id
 * Body: { name, duration_minutes }
 * - Hanya admin cabang pemilik paket
 */
export const updatePackage = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });
    if (isSuperAdmin(req.user.role_id)) return res.status(403).json({ message: "Super Admin tidak boleh update paket" });

    const id = Number(req.params.id);
    const name = String(req.body.name || "").trim();
    const durationMinutes = Number(req.body.duration_minutes);

    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ message: "ID tidak valid" });
    if (!name) return res.status(400).json({ message: "name wajib" });
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      return res.status(400).json({ message: "duration_minutes tidak valid" });
    }

    const u = await pool.query("SELECT branch_id FROM users WHERE id = $1 LIMIT 1", [req.user.id]);
    const branchId = u.rows[0]?.branch_id;
    if (!branchId) return res.status(400).json({ message: "Akun ini belum diset cabang (branch_id)." });

    const pkg = await pool.query("SELECT * FROM packages WHERE id = $1 LIMIT 1", [id]);
    if (pkg.rowCount === 0) return res.status(404).json({ message: "Paket tidak ditemukan" });
    if (Number(pkg.rows[0].branch_id) !== Number(branchId)) return res.status(403).json({ message: "Akses ditolak" });

    const pr = await pool.query("SELECT id, price FROM pricing WHERE branch_id = $1 LIMIT 1", [branchId]);
    if (pr.rowCount === 0) return res.status(400).json({ message: "Cabang belum punya penetapan harga (pricing)" });

    const pricingId = pr.rows[0].id;
    const pricePerMinute = Number(pr.rows[0].price);
    const totalPrice = durationMinutes * pricePerMinute;
    const timeInterval = `${durationMinutes} minutes`;

    const upd = await pool.query(
      `
      UPDATE packages
      SET name = $1,
          price = $2,
          pricing_id = $3,
          time = $4::interval,
          updated_at = NOW()
      WHERE id = $5
      RETURNING *
      `,
      [name, totalPrice, pricingId, timeInterval, id]
    );

    return res.json(upd.rows[0]);
  } catch (err) {
    console.error("updatePackage error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

/**
 * DELETE /api/packages/:id
 * - Hanya admin cabang pemilik paket
 */
export const deletePackage = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ message: "Unauthorized" });
    if (isSuperAdmin(req.user.role_id)) return res.status(403).json({ message: "Super Admin tidak boleh hapus paket" });

    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ message: "ID tidak valid" });

    const u = await pool.query("SELECT branch_id FROM users WHERE id = $1 LIMIT 1", [req.user.id]);
    const branchId = u.rows[0]?.branch_id;
    if (!branchId) return res.status(400).json({ message: "Akun ini belum diset cabang (branch_id)." });

    const pkg = await pool.query("SELECT * FROM packages WHERE id = $1 LIMIT 1", [id]);
    if (pkg.rowCount === 0) return res.status(404).json({ message: "Paket tidak ditemukan" });
    if (Number(pkg.rows[0].branch_id) !== Number(branchId)) return res.status(403).json({ message: "Akses ditolak" });

    await pool.query("DELETE FROM packages WHERE id = $1", [id]);
    return res.json({ message: "Deleted" });
  } catch (err) {
    console.error("deletePackage error:", err);
    return res.status(500).json({ message: "Terjadi kesalahan server", detail: err.message });
  }
};

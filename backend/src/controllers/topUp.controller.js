import pool from "../config/db.js";

export const getTopUps = async (req, res) => {
  try {
    const { voucher_id } = req.query;

    const params = [];
    let where = "";
    if (voucher_id) {
      params.push(Number(voucher_id));
      where = `WHERE t.voucher_id = $1`;
    }

    const q = `
      SELECT
        t.id,
        t.voucher_id,
        t.package_id,
        t.amount,
        t.minutes,
        t.status,
        t.applied_at,
        t.expires_at,
        t.created_at,

        v.code AS voucher_code,
        npo.id AS owner_id,
        npo.name AS owner_name,

        p.name AS package_name
      FROM top_ups t
      JOIN vouchers v ON v.id = t.voucher_id
      JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
      LEFT JOIN packages p ON p.id = t.package_id
      ${where}
      ORDER BY t.id DESC
    `;

    const { rows } = await pool.query(q, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const createTopUp = async (req, res) => {
  const voucher_code = (req.body?.voucher_code || "").trim().toUpperCase();
  const package_id = Number(req.body?.package_id);

  if (!voucher_code) {
    return res.status(400).json({ message: "voucher_code wajib diisi" });
  }
  if (!Number.isInteger(package_id)) {
    return res.status(400).json({ message: "package_id wajib diisi dan harus angka" });
  }

  try {
    // 1) lookup voucher by code
    const voucherRes = await pool.query(
      `
      SELECT v.id, v.code, v.name_phone_owner_id, npo.name AS owner_name
      FROM vouchers v
      JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
      WHERE v.code = $1
      `,
      [voucher_code]
    );

    if (voucherRes.rowCount === 0) {
      return res.status(404).json({ message: "Voucher code tidak ditemukan" });
    }

    const voucher = voucherRes.rows[0];

    // 2) ambil paket (sesuaikan dengan schema kamu: price & time)
    const pkgRes = await pool.query(
      `SELECT id, name, price, "time" FROM packages WHERE id = $1`,
      [package_id]
    );

    if (pkgRes.rowCount === 0) {
      return res.status(404).json({ message: "Paket tidak ditemukan" });
    }

    const pkg = pkgRes.rows[0];
    const amount = Number(pkg.price) || 0;
    const minutes = Number(pkg.time) || 0;

    // 3) insert topup (status langsung applied)
    const insertRes = await pool.query(
      `
      INSERT INTO top_ups
        (voucher_id, package_id, amount, minutes, status, applied_at)
      VALUES
        ($1, $2, $3, $4, 'applied', NOW())
      RETURNING id, voucher_id, package_id, amount, minutes, status, applied_at, expires_at, created_at
      `,
      [voucher.id, pkg.id, amount, minutes]
    );

    res.status(201).json({
      ...insertRes.rows[0],
      voucher_code: voucher.code,
      owner_name: voucher.owner_name,
      package_name: pkg.name,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

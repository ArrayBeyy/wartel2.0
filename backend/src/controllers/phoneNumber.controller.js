import pool from "../config/db.js";

/**
 * ===============================
 * HELPER: Normalisasi nomor ke E.164
 * ===============================
 */
function normalizePhoneE164({ dialCode, nationalNumber }) {
  let n = String(nationalNumber || "")
    .trim()
    .replace(/[^\d]/g, "");

  if (!dialCode || !String(dialCode).startsWith("+")) {
    throw new Error("dial_code tidak valid");
  }

  while (n.startsWith("0")) n = n.slice(1);
  if (!n) throw new Error("Nomor telepon tidak valid");

  return `${dialCode}${n}`;
}

/**
 * ===============================
 * GET PHONE NUMBERS
 * ===============================
 */
export const getPhoneNumbers = async (req, res) => {
  try {
    const q = String(req.query.q || "").toLowerCase().trim();
    const params = [];
    let where = "WHERE 1=1";

    if (q) {
      params.push(`%${q}%`);
      where += `
        AND (
          CAST(pn.id AS TEXT) ILIKE $${params.length}
          OR LOWER(npo.name) ILIKE $${params.length}
          OR LOWER(pn.target_name) ILIKE $${params.length}
          OR LOWER(pn.phone) ILIKE $${params.length}
          OR LOWER(COALESCE(pn.phone_e164,'')) ILIKE $${params.length}
        )
      `;
    }

    const sql = `
      SELECT
        pn.id,
        pn.name_phone_owner_id,
        npo.name AS owner_name,
        pn.target_name,
        pn.phone AS phone_number,
        pn.dial_code,
        pn.country_code,
        pn.phone_e164,
        pn.created_at
      FROM phone_numbers pn
      JOIN name_phone_owners npo ON npo.id = pn.name_phone_owner_id
      ${where}
      ORDER BY pn.id DESC
    `;

    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getPhoneNumbers error:", err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * ===============================
 * CREATE PHONE NUMBER
 * ===============================
 */
export const createPhoneNumber = async (req, res) => {
  try {
    const {
      name_phone_owner_id,
      target_name,
      phone_number,
      dial_code,
      country_code,
    } = req.body;

    if (!name_phone_owner_id || !target_name || !phone_number || !dial_code) {
      return res.status(400).json({ message: "Data wajib belum lengkap" });
    }

    const phone_e164 = normalizePhoneE164({
      dialCode: dial_code,
      nationalNumber: phone_number,
    });

    // Cegah duplikat
    const exists = await pool.query(
      `SELECT id FROM phone_numbers
       WHERE name_phone_owner_id = $1 AND phone_e164 = $2`,
      [name_phone_owner_id, phone_e164]
    );

    if (exists.rowCount > 0) {
      return res.status(409).json({
        message: "Nomor ini sudah terdaftar untuk pemilik tersebut",
      });
    }

    const { rows } = await pool.query(
      `
      INSERT INTO phone_numbers
        (name_phone_owner_id, target_name, phone, dial_code, country_code, phone_e164)
      VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING *
      `,
      [
        name_phone_owner_id,
        target_name,
        phone_number,
        dial_code,
        country_code || "ID",
        phone_e164,
      ]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createPhoneNumber error:", err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * ===============================
 * UPDATE PHONE NUMBER
 * ===============================
 */
export const updatePhoneNumber = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID tidak valid" });

    const {
      name_phone_owner_id,
      target_name,
      phone_number,
      dial_code,
      country_code,
    } = req.body;

    const phone_e164 = normalizePhoneE164({
      dialCode: dial_code,
      nationalNumber: phone_number,
    });

    const { rows } = await pool.query(
      `
      UPDATE phone_numbers
      SET
        name_phone_owner_id = $1,
        target_name = $2,
        phone = $3,
        dial_code = $4,
        country_code = $5,
        phone_e164 = $6,
        updated_at = now()
      WHERE id = $7
      RETURNING *
      `,
      [
        name_phone_owner_id,
        target_name,
        phone_number,
        dial_code,
        country_code || "ID",
        phone_e164,
        id,
      ]
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Data tidak ditemukan" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("updatePhoneNumber error:", err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * ===============================
 * DELETE PHONE NUMBER
 * ===============================
 */
export const deletePhoneNumber = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID tidak valid" });

    const del = await pool.query(
      `DELETE FROM phone_numbers WHERE id = $1 RETURNING id`,
      [id]
    );

    if (del.rowCount === 0) {
      return res.status(404).json({ message: "Data tidak ditemukan" });
    }

    res.json({ message: "Berhasil dihapus" });
  } catch (err) {
    console.error("deletePhoneNumber error:", err);
    res.status(500).json({ message: err.message });
  }
};

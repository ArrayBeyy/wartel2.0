import pool from "../config/db.js";

export const getNamePhoneOwners = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, created_at
       FROM name_phone_owners
       ORDER BY id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const createNamePhoneOwner = async (req, res) => {
  const { name } = req.body;

  const clean = (name || "").trim();
  if (!clean) return res.status(400).json({ message: "Nama wajib diisi" });

  try {
    // Optional: cegah nama duplikat (kalau kamu mau)
    // const dup = await pool.query("SELECT 1 FROM name_phone_owners WHERE lower(name)=lower($1)", [clean]);
    // if (dup.rowCount) return res.status(409).json({ message: "Nama sudah ada" });

    const { rows } = await pool.query(
      `INSERT INTO name_phone_owners (name)
       VALUES ($1)
       RETURNING id, name, created_at`,
      [clean]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateNamePhoneOwner = async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  const clean = (name || "").trim();
  if (!clean) return res.status(400).json({ message: "Nama wajib diisi" });

  try {
    const { rows, rowCount } = await pool.query(
      `UPDATE name_phone_owners
       SET name = $1
       WHERE id = $2
       RETURNING id, name, created_at`,
      [clean, id]
    );

    if (!rowCount) return res.status(404).json({ message: "Data tidak ditemukan" });

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteNamePhoneOwner = async (req, res) => {
  const { id } = req.params;

  try {
    // Jika nanti voucher sudah terikat unique ke owner, delete bisa gagal karena FK.
    // Itu bagus untuk integritas data.
    const result = await pool.query(
      `DELETE FROM name_phone_owners WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Data tidak ditemukan" });
    }

    res.json({ message: "Berhasil dihapus" });
  } catch (err) {
    // FK violation
    if (err.code === "23503") {
      return res.status(409).json({
        message: "Tidak bisa hapus: owner masih dipakai (punya relasi voucher/phone number).",
      });
    }
    res.status(500).json({ message: err.message });
  }
};

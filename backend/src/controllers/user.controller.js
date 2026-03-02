import pool from "../config/db.js"
import bcrypt from "bcryptjs"

// GET ALL USERS (join role + branch)
export const getUsers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role_id,
        r.name AS role_name,
        u.branch_id,
        b.name AS branch_name
      FROM users u
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN branches b ON b.id = u.branch_id
      ORDER BY u.id ASC
    `)

    return res.json(result.rows)
  } catch (error) {
    console.error("getUsers error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// GET USER BY ID
export const getUserById = async (req, res) => {
  const { id } = req.params
  try {
    const result = await pool.query(
      `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role_id,
        r.name AS role_name,
        u.branch_id,
        b.name AS branch_name
      FROM users u
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN branches b ON b.id = u.branch_id
      WHERE u.id = $1
      LIMIT 1
    `,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" })
    }
    return res.json(result.rows[0])
  } catch (error) {
    console.error("getUserById error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// CREATE USER (Super Admin)
export const createUser = async (req, res) => {
  const { role_id: requesterRoleId } = req.user
  if (Number(requesterRoleId) !== 1) return res.status(403).json({ message: "Akses ditolak" })

  const { name, email, password, role_id, branch_id } = req.body

  if (!name || !email || !password || !role_id || !branch_id) {
    return res.status(400).json({ message: "Nama, email, password, role, dan cabang wajib diisi" })
  }

  try {
    // email unique check
    const cek = await pool.query("SELECT id FROM users WHERE email = $1 LIMIT 1", [email])
    if (cek.rows.length > 0) {
      return res.status(400).json({ message: "Email sudah digunakan" })
    }

    const hashed = await bcrypt.hash(password, 10)

    const result = await pool.query(
      `
      INSERT INTO users (name, email, password, role_id, branch_id, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING id, name, email, role_id, branch_id
    `,
      [name.trim(), email.trim().toLowerCase(), hashed, role_id, branch_id]
    )

    return res.status(201).json({ message: "User berhasil dibuat", user: result.rows[0] })
  } catch (error) {
    console.error("createUser error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// UPDATE USER (Super Admin)
// password opsional (kalau kosong, tidak update password)
export const updateUser = async (req, res) => {
  const { role_id: requesterRoleId } = req.user
  if (Number(requesterRoleId) !== 1) return res.status(403).json({ message: "Akses ditolak" })

  const { id } = req.params
  const { name, email, password, role_id, branch_id } = req.body

  if (!name || !email || !role_id || !branch_id) {
    return res.status(400).json({ message: "Nama, email, role, dan cabang wajib diisi" })
  }

  try {
    // cek email dipakai user lain
    const cek = await pool.query("SELECT id FROM users WHERE email=$1 AND id <> $2 LIMIT 1", [
      email.trim().toLowerCase(),
      id,
    ])
    if (cek.rows.length > 0) {
      return res.status(400).json({ message: "Email sudah digunakan user lain" })
    }

    if (password && String(password).trim().length > 0) {
      const hashed = await bcrypt.hash(password, 10)
      const result = await pool.query(
        `
        UPDATE users
        SET name=$1, email=$2, password=$3, role_id=$4, branch_id=$5, updated_at=NOW()
        WHERE id=$6
        RETURNING id, name, email, role_id, branch_id
      `,
        [name.trim(), email.trim().toLowerCase(), hashed, role_id, branch_id, id]
      )
      if (result.rows.length === 0) return res.status(404).json({ message: "User tidak ditemukan" })
      return res.json({ message: "User berhasil diupdate", user: result.rows[0] })
    } else {
      const result = await pool.query(
        `
        UPDATE users
        SET name=$1, email=$2, role_id=$3, branch_id=$4, updated_at=NOW()
        WHERE id=$5
        RETURNING id, name, email, role_id, branch_id
      `,
        [name.trim(), email.trim().toLowerCase(), role_id, branch_id, id]
      )
      if (result.rows.length === 0) return res.status(404).json({ message: "User tidak ditemukan" })
      return res.json({ message: "User berhasil diupdate", user: result.rows[0] })
    }
  } catch (error) {
    console.error("updateUser error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// DELETE USER (Super Admin)
export const deleteUser = async (req, res) => {
  const { role_id: requesterRoleId } = req.user
  if (Number(requesterRoleId) !== 1) return res.status(403).json({ message: "Akses ditolak" })

  const { id } = req.params
  try {
    const result = await pool.query("DELETE FROM users WHERE id=$1 RETURNING id", [id])
    if (result.rows.length === 0) return res.status(404).json({ message: "User tidak ditemukan" })
    return res.json({ message: "User berhasil dihapus" })
  } catch (error) {
    console.error("deleteUser error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

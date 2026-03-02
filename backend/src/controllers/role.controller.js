import pool from "../config/db.js"

// helper: pastikan super admin
const isSuperAdmin = (req) => Number(req?.user?.role_id) === 1

// GET ALL ROLES
export const getRoles = async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name FROM roles ORDER BY id ASC")
    return res.json(result.rows)
  } catch (error) {
    console.error("getRoles error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// GET SINGLE ROLE BY ID
export const getRoleById = async (req, res) => {
  const id = Number(req.params.id)
  if (!id) return res.status(400).json({ message: "ID tidak valid" })

  try {
    const result = await pool.query("SELECT id, name FROM roles WHERE id = $1", [id])
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Role tidak ditemukan" })
    }
    return res.json(result.rows[0])
  } catch (error) {
    console.error("getRoleById error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// CREATE NEW ROLE (Only Super Admin)
export const createRole = async (req, res) => {
  if (!isSuperAdmin(req)) return res.status(403).json({ message: "Akses ditolak" })

  const name = String(req.body?.name ?? "").trim()
  if (!name) return res.status(400).json({ message: "Nama role wajib diisi" })

  try {
    const result = await pool.query(
      "INSERT INTO roles (name, created_at, updated_at) VALUES ($1, NOW(), NOW()) RETURNING id, name",
      [name]
    )
    return res.status(201).json(result.rows[0])
  } catch (error) {
    // duplicate key (kalau kolom name UNIQUE)
    if (error.code === "23505") {
      return res.status(409).json({ message: "Role sudah ada" })
    }
    console.error("createRole error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// UPDATE ROLE (Only Super Admin)
export const updateRole = async (req, res) => {
  if (!isSuperAdmin(req)) return res.status(403).json({ message: "Akses ditolak" })

  const id = Number(req.params.id)
  if (!id) return res.status(400).json({ message: "ID tidak valid" })

  const name = String(req.body?.name ?? "").trim()
  if (!name) return res.status(400).json({ message: "Nama role wajib diisi" })

  try {
    const result = await pool.query(
      "UPDATE roles SET name = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name",
      [name, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Role tidak ditemukan" })
    }

    return res.json(result.rows[0])
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Role sudah ada" })
    }
    console.error("updateRole error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// DELETE ROLE (Only Super Admin)
export const deleteRole = async (req, res) => {
  if (!isSuperAdmin(req)) return res.status(403).json({ message: "Akses ditolak" })

  const id = Number(req.params.id)
  if (!id) return res.status(400).json({ message: "ID tidak valid" })

  try {
    const result = await pool.query(
      "DELETE FROM roles WHERE id = $1 RETURNING id, name",
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Role tidak ditemukan" })
    }

    return res.json({ message: "Role berhasil dihapus", deleted: result.rows[0] })
  } catch (error) {
    console.error("deleteRole error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

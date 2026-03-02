import pool from "../config/db.js"

// GET ALL
export const getBranches = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM branches ORDER BY id ASC")
    return res.json(result.rows)
  } catch (error) {
    console.error("getBranches error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// GET BY ID
export const getBranchById = async (req, res) => {
  const { id } = req.params
  try {
    const result = await pool.query("SELECT * FROM branches WHERE id = $1", [id])
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Cabang tidak ditemukan" })
    }
    return res.json(result.rows[0])
  } catch (error) {
    console.error("getBranchById error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// CREATE (Super Admin only)
export const createBranch = async (req, res) => {
  const { role_id } = req.user
  if (Number(role_id) !== 1) return res.status(403).json({ message: "Akses ditolak" })

  const { name } = req.body
  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: "Nama cabang wajib diisi" })
  }

  try {
    const result = await pool.query(
      "INSERT INTO branches (name, created_at, updated_at) VALUES ($1, NOW(), NOW()) RETURNING *",
      [String(name).trim()]
    )

    // ✅ ambil id cabang baru
    const newBranchId = result.rows[0]?.id

    // ✅ otomatis buat default pricing untuk cabang baru (harga 0)
    // aman walaupun sudah ada (ON CONFLICT DO NOTHING)
    if (newBranchId) {
      await pool.query(
        "INSERT INTO branch_pricings (branch_id, price, created_at, updated_at) VALUES ($1, 0, NOW(), NOW()) ON CONFLICT (branch_id) DO NOTHING",
        [newBranchId]
      )
    }

    return res.status(201).json(result.rows[0])
  } catch (error) {
    console.error("createBranch error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// UPDATE (Super Admin only)
export const updateBranch = async (req, res) => {
  const { role_id } = req.user
  if (Number(role_id) !== 1) return res.status(403).json({ message: "Akses ditolak" })

  const { id } = req.params
  const { name } = req.body
  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: "Nama cabang wajib diisi" })
  }

  try {
    const result = await pool.query(
      "UPDATE branches SET name=$1, updated_at=NOW() WHERE id=$2 RETURNING *",
      [String(name).trim(), id]
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Cabang tidak ditemukan" })
    }
    return res.json(result.rows[0])
  } catch (error) {
    console.error("updateBranch error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

// DELETE (Super Admin only)
export const deleteBranch = async (req, res) => {
  const { role_id } = req.user
  if (Number(role_id) !== 1) return res.status(403).json({ message: "Akses ditolak" })

  const { id } = req.params
  try {
    const result = await pool.query("DELETE FROM branches WHERE id=$1 RETURNING *", [id])
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Cabang tidak ditemukan" })
    }
    return res.json({ message: "Cabang berhasil dihapus" })
  } catch (error) {
    console.error("deleteBranch error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

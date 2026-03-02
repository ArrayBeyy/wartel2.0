import pool from "../config/db.js"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

/**
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    const rawEmail = req.body?.email
    const rawPassword = req.body?.password

    const email = String(rawEmail ?? "").trim().toLowerCase()
    const password = String(rawPassword ?? "")

    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi" })
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT_SECRET belum diset di server" })
    }

    const query = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.password,
        u.role_id,
        r.name AS role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE LOWER(u.email) = $1
      LIMIT 1
    `
    const result = await pool.query(query, [email])

    if (result.rowCount === 0) {
      return res.status(401).json({ message: "Email atau password salah" })
    }

    const user = result.rows[0]

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(401).json({ message: "Email atau password salah" })
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role_id: user.role_id,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    )

    return res.status(200).json({
      message: "Login berhasil",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role_name, // ✅ cocok dengan Dashboard.jsx kamu (Role: {user.role_name})
      },
    })
  } catch (error) {
    console.error("login error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

/**
 * GET /api/auth/me
 * Ambil user dari token
 */
export const me = async (req, res) => {
  try {
    const userId = Number(req.user?.id)
    if (!userId) {
      return res.status(401).json({ message: "Token tidak valid" })
    }

    const query = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role_id,
        r.name AS role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
      LIMIT 1
    `
    const result = await pool.query(query, [userId])

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" })
    }

    return res.status(200).json(result.rows[0])
  } catch (error) {
    console.error("me error:", error)
    return res.status(500).json({ message: "Terjadi kesalahan server" })
  }
}

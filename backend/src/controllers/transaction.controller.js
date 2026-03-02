import pool from "../config/db.js"

export const getAllTransactions = async (req, res) => {
  const result = await pool.query(`
    SELECT *
    FROM transactions
    ORDER BY created_at DESC
  `)
  res.json(result.rows)
}

export const createTransaction = async (req, res) => {
  const {
    package_id,
    user_id,
    customer_name,
    package_name,
    time,
    price,
    code,
    reference
  } = req.body

  const result = await pool.query(
    `INSERT INTO transactions (
      package_id, user_id, customer_name,
      package_name, time, price, code, reference
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    RETURNING *`,
    [
      package_id,
      user_id,
      customer_name,
      package_name,
      time,
      price,
      code,
      reference
    ]
  )

  res.status(201).json(result.rows[0])
}

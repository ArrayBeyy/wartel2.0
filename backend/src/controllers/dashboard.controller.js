import pool from "../config/db.js";

export const getSummary = async (req, res) => {
  try {
    const [branches, users, roles, owners] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS total FROM branches"),
      pool.query("SELECT COUNT(*)::int AS total FROM users"),
      pool.query("SELECT COUNT(*)::int AS total FROM roles"),
      pool.query("SELECT COUNT(*)::int AS total FROM name_phone_owners"),
    ]);

    // users by role (buat pie chart super admin)
    const usersByRoleRes = await pool.query(`
      SELECT r.name AS role_name, COUNT(u.id)::int AS total
      FROM roles r
      LEFT JOIN users u ON u.role_id = r.id
      GROUP BY r.name
      ORDER BY total DESC
    `);

    // sales 14 days untuk KPI admin
    const sales14 = await pool.query(`
      SELECT COALESCE(SUM(amount),0)::int AS total
      FROM top_ups
      WHERE created_at >= NOW() - INTERVAL '14 days'
    `);

    res.json({
      branches: branches.rows[0].total,
      users: users.rows[0].total,
      roles: roles.rows[0].total,
      owners: owners.rows[0].total,
      usersByRole: usersByRoleRes.rows,
      sales14Days: sales14.rows[0].total,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getSalesDaily = async (req, res) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days || 14), 7), 60);

    const q = `
      SELECT
        TO_CHAR(DATE(created_at), 'YYYY-MM-DD') AS date,
        COALESCE(SUM(amount),0)::int AS total_amount
      FROM top_ups
      WHERE created_at >= NOW() - ($1 || ' days')::interval
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at)
    `;

    const { rows } = await pool.query(q, [days]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

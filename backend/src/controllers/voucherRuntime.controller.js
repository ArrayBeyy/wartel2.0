import pool from "../config/db.js";

/**
 * Helper: cari voucher by code (dipakai runtime)
 */
async function findVoucherByCode(code, client = pool) {
  const { rows, rowCount } = await client.query(
    `
    SELECT 
      v.id AS voucher_id,
      v.code,
      v.name_phone_owner_id AS owner_id,
      npo.name AS owner_name,
      v.created_at
    FROM vouchers v
    JOIN name_phone_owners npo ON npo.id = v.name_phone_owner_id
    WHERE v.code = $1
    `,
    [code]
  );

  if (!rowCount) return null;
  return rows[0];
}

/**
 * Helper: hitung saldo menit (ledger)
 */
async function getRemainingMinutes(voucherId, client = pool) {
  const { rows } = await client.query(
    `
    SELECT
      COALESCE((SELECT SUM(t.minutes) FROM top_ups t WHERE t.voucher_id = $1), 0) AS credit_minutes,
      COALESCE((SELECT SUM(u.minutes) FROM usages u WHERE u.voucher_id = $1), 0) AS debit_minutes
    `,
    [voucherId]
  );

  const credit = Number(rows[0].credit_minutes || 0);
  const debit = Number(rows[0].debit_minutes || 0);
  const remaining = credit - debit;
  return remaining < 0 ? 0 : remaining;
}

/**
 * POST /api/read/voucher
 * body: { code: "67TDS7" }
 * return: voucher info + remaining_minutes
 */
export const readVoucherRuntime = async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "code wajib diisi" });

    const voucher = await findVoucherByCode(code);
    if (!voucher) return res.status(404).json({ message: "Voucher tidak ditemukan" });

    const remaining = await getRemainingMinutes(voucher.voucher_id);

    return res.json({
      ...voucher,
      remaining_minutes: remaining,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * POST /api/use/voucher
 * body: { code: "67TDS7" }
 * - Start session berdasarkan remaining_minutes saat ini
 * - Kalau ada session aktif, balikin session itu (biar tidak double start)
 * return: voucher info + remaining_minutes + expiry_time(epoch ms)
 */
export const useVoucherRuntime = async (req, res) => {
  const client = await pool.connect();
  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "code wajib diisi" });

    await client.query("BEGIN");

    const voucher = await findVoucherByCode(code, client);
    if (!voucher) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Voucher tidak ditemukan" });
    }

    // cek session aktif
    const active = await client.query(
      `
      SELECT id, started_at, expires_at
      FROM sessions
      WHERE voucher_id = $1 AND is_active = TRUE
      ORDER BY id DESC
      LIMIT 1
      `,
      [voucher.voucher_id]
    );

    if (active.rowCount > 0) {
      const expiry = new Date(active.rows[0].expires_at).getTime();
      const remaining = await getRemainingMinutes(voucher.voucher_id, client);

      await client.query("COMMIT");
      return res.json({
        ...voucher,
        remaining_minutes: remaining,
        expiry_time: expiry,
        session_id: active.rows[0].id,
        status: "already_running",
      });
    }

    const remaining = await getRemainingMinutes(voucher.voucher_id, client);
    if (remaining <= 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Saldo menit habis", remaining_minutes: 0 });
    }

    // buat expires_at = now + remaining_minutes
    const now = new Date();
    const expiresAt = new Date(now.getTime() + remaining * 60 * 1000);

    const ins = await client.query(
      `
      INSERT INTO sessions (voucher_id, started_at, expires_at, is_active)
      VALUES ($1, NOW(), $2, TRUE)
      RETURNING id, started_at, expires_at
      `,
      [voucher.voucher_id, expiresAt]
    );

    await client.query("COMMIT");

    return res.json({
      ...voucher,
      remaining_minutes: remaining,
      expiry_time: new Date(ins.rows[0].expires_at).getTime(),
      session_id: ins.rows[0].id,
      status: "started",
    });
  } catch (err) {
    try { await client.query("ROLLBACK"); } catch (_) {}
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

/**
 * POST /api/stop/voucher
 * body: { code: "67TDS7" }
 * - stop session aktif (kalau ada)
 * - hitung used_minutes = ceil((now - started_at)/60s)
 * - insert ke usages (debit)
 * return: remaining_minutes terbaru
 */
export const stopVoucherRuntime = async (req, res) => {
  const client = await pool.connect();
  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "code wajib diisi" });

    await client.query("BEGIN");

    const voucher = await findVoucherByCode(code, client);
    if (!voucher) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Voucher tidak ditemukan" });
    }

    const active = await client.query(
      `
      SELECT id, started_at, expires_at
      FROM sessions
      WHERE voucher_id = $1 AND is_active = TRUE
      ORDER BY id DESC
      LIMIT 1
      `,
      [voucher.voucher_id]
    );

    // kalau tidak ada session aktif, anggap idempotent
    if (active.rowCount === 0) {
      const remaining = await getRemainingMinutes(voucher.voucher_id, client);
      await client.query("COMMIT");
      return res.json({
        ...voucher,
        remaining_minutes: remaining,
        status: "no_active_session",
      });
    }

    const session = active.rows[0];
    const startedAt = new Date(session.started_at).getTime();
    const now = Date.now();

    const diffMs = now - startedAt;
    const usedMinutes = Math.max(1, Math.ceil(diffMs / 60000)); // minimal 1 menit

    // insert debit
    await client.query(
      `
      INSERT INTO usages (voucher_id, minutes, started_at, stopped_at)
      VALUES ($1, $2, $3, NOW())
      `,
      [voucher.voucher_id, usedMinutes, new Date(startedAt)]
    );

    // matikan session
    await client.query(
      `
      UPDATE sessions
      SET is_active = FALSE, stopped_at = NOW()
      WHERE id = $1
      `,
      [session.id]
    );

    const remainingAfter = await getRemainingMinutes(voucher.voucher_id, client);

    await client.query("COMMIT");

    return res.json({
      ...voucher,
      used_minutes: usedMinutes,
      remaining_minutes: remainingAfter,
      status: "stopped",
    });
  } catch (err) {
    try { await client.query("ROLLBACK"); } catch (_) {}
    return res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
};

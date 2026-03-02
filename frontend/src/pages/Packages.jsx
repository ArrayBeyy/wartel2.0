import { useEffect, useMemo, useState } from "react"
import api from "../api/axios"
import { useAuth } from "../context/AuthContext"

export default function Packages() {
  const { user } = useAuth()

  // Kamu pakai role_id === 1 sebagai SUPER ADMIN
  const isSuperAdmin = Number(user?.role_id) === 1

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState("")

  // modal state
  const [openModal, setOpenModal] = useState(false)
  const [editItem, setEditItem] = useState(null)

  // form
  const [name, setName] = useState("")
  const [durationMinutes, setDurationMinutes] = useState("")
  const [pricePreview, setPricePreview] = useState("") // hanya preview, bukan dikirim

  // dropdown action
  const [openActionId, setOpenActionId] = useState(null)

  // pricing per minute (untuk admin cabang)
  const [minutePrice, setMinutePrice] = useState(0)
  const [pricingReady, setPricingReady] = useState(true) // false kalau pricing belum ada

  const formatRupiah = (n) => {
    const num = Number(n || 0)
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(num)
  }

  /**
   * Ambil pricing cabang (harga per menit) untuk admin cabang.
   * Karena kamu belum kasih route pastinya, kita coba /pricing dulu,
   * kalau 404 fallback ke /pricings.
   */
  const fetchMinutePriceIfNeeded = async () => {
    if (isSuperAdmin) return

    try {
      let res
      try {
        res = await api.get("/pricing")
      } catch (e) {
        // fallback jika backend route-nya plural
        if (e?.response?.status === 404) {
          res = await api.get("/pricings")
        } else {
          throw e
        }
      }

      const row = Array.isArray(res.data) ? res.data[0] : res.data
      const p = Number(row?.price)

      if (!Number.isFinite(p) || p <= 0) {
        setMinutePrice(0)
        setPricingReady(false)
        return
      }

      setMinutePrice(p)
      setPricingReady(true)
    } catch (e) {
      // kalau pricing endpoint error, anggap belum siap
      console.error("fetchMinutePriceIfNeeded error:", e)
      setMinutePrice(0)
      setPricingReady(false)
    }
  }

  const fetchPackages = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await api.get("/packages")
      setItems(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      console.error("fetchPackages error:", e)
      setError(e?.response?.data?.message || e?.response?.data?.detail || "Terjadi kesalahan server")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    ;(async () => {
      try {
        await fetchMinutePriceIfNeeded()
        await fetchPackages()
      } catch (e) {
        console.error(e)
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // auto preview harga untuk admin cabang
  useEffect(() => {
    if (isSuperAdmin) {
      setPricePreview("")
      return
    }

    const d = Number(durationMinutes)
    if (!Number.isFinite(d) || d <= 0 || !Number.isFinite(minutePrice) || minutePrice <= 0) {
      setPricePreview("")
      return
    }

    setPricePreview(String(d * minutePrice))
  }, [durationMinutes, minutePrice, isSuperAdmin])

  const resetForm = () => {
    setName("")
    setDurationMinutes("")
    setPricePreview("")
    setEditItem(null)
  }

  const openAdd = () => {
    setSuccess("")
    setError("")
    resetForm()
    setOpenModal(true)
  }

  const openEdit = (row) => {
    setSuccess("")
    setError("")
    setEditItem(row)
    setName(row.name ?? "")
    // backend kita desain mengirim duration_minutes
    setDurationMinutes(String(row.duration_minutes ?? ""))
    // pakai price dari server sebagai referensi tampilan
    setPricePreview(String(row.price ?? ""))
    setOpenModal(true)
    setOpenActionId(null)
  }

  const closeModal = () => {
    setOpenModal(false)
    resetForm()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    // Admin cabang wajib punya pricing dulu
    if (!isSuperAdmin && !pricingReady) {
      return setError("Penetapan harga belum tersedia untuk cabang ini. Isi dulu di menu Penetapan Harga.")
    }

    const nameVal = String(name || "").trim()
    const durVal = Number(durationMinutes)

    if (!nameVal) return setError("Nama paket wajib diisi")
    if (!Number.isFinite(durVal) || durVal <= 0) return setError("Durasi menit tidak valid")

    // PENTING: jangan kirim price, backend yang hitung
    const payload = {
      name: nameVal,
      duration_minutes: durVal,
    }

    try {
      if (editItem?.id) {
        await api.put(`/packages/${editItem.id}`, payload)
        setSuccess("Paket berhasil diperbarui")
      } else {
        await api.post("/packages", payload)
        setSuccess("Paket berhasil ditambahkan")
      }

      closeModal()
      await fetchPackages()
    } catch (e2) {
      console.error("submit package error:", e2)
      setError(e2?.response?.data?.message || e2?.response?.data?.detail || "Terjadi kesalahan server")
    }
  }

  const handleDelete = async (row) => {
    setOpenActionId(null)
    if (!window.confirm(`Hapus paket "${row.name}"?`)) return
    setError("")
    setSuccess("")
    try {
      await api.delete(`/packages/${row.id}`)
      setSuccess("Paket berhasil dihapus")
      await fetchPackages()
    } catch (e) {
      console.error("delete package error:", e)
      setError(e?.response?.data?.message || e?.response?.data?.detail || "Terjadi kesalahan server")
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((x) => {
      const n = String(x.name || "").toLowerCase()
      const d = String(x.duration_minutes ?? "").toLowerCase()
      return n.includes(q) || d.includes(q)
    })
  }, [items, search])

  const visible = useMemo(() => filtered.slice(0, pageSize), [filtered, pageSize])

  if (loading) return <div style={{ padding: 20 }}>Loading...</div>

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <h2 style={styles.title}>Paket Data</h2>
        <div style={styles.breadcrumb}>Home / Paket</div>
      </div>

      {success ? <div style={{ ...styles.alert, ...styles.alertSuccess }}>{success}</div> : null}
      {error ? <div style={{ ...styles.alert, ...styles.alertError }}>{error}</div> : null}

      {!isSuperAdmin && !pricingReady ? (
        <div style={{ ...styles.alert, ...styles.alertError }}>
          Penetapan harga cabang belum ada. Isi dulu di menu Penetapan Harga agar bisa membuat paket.
        </div>
      ) : null}

      <div style={styles.card}>
        <button onClick={openAdd} style={styles.addBtn} disabled={!isSuperAdmin && !pricingReady}>
          + Add
        </button>

        <div style={styles.topControls}>
          <div style={styles.leftControl}>
            <span style={styles.label}>Tampilkan</span>
            <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} style={styles.select}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span style={styles.label}>data</span>
          </div>

          <div style={styles.rightControl}>
            <span style={styles.label}>Cari:</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} style={styles.search} />
          </div>
        </div>

        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Nama</th>
                <th style={styles.th}>Durasi</th>
                <th style={styles.th}>Harga</th>
                <th style={styles.thCenter}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={5} style={styles.tdMuted}>Data tidak ditemukan</td>
                </tr>
              ) : (
                visible.map((row) => (
                  <tr key={row.id}>
                    <td style={styles.td}>{row.id}</td>
                    <td style={styles.td}>{row.name}</td>
                    <td style={styles.td}>{row.duration_minutes ?? "-"} menit</td>
                    <td style={styles.td}>{formatRupiah(row.price)}</td>
                    <td style={styles.tdCenter}>
                      <div style={{ position: "relative", display: "inline-block" }}>
                        <button
                          type="button"
                          style={styles.actionBtn}
                          onClick={() => setOpenActionId(openActionId === row.id ? null : row.id)}
                        >
                          Action ▾
                        </button>

                        {openActionId === row.id && (
                          <div style={styles.actionMenu} onMouseLeave={() => setOpenActionId(null)}>
                            <button style={styles.actionItem} onClick={() => openEdit(row)}>✎ Edit</button>
                            <button style={styles.actionItemDanger} onClick={() => handleDelete(row)}>🗑 Delete</button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===== Modal Form ===== */}
      {openModal && (
        <div style={styles.modalOverlay} onClick={closeModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitle}>Package Form</div>
              <button onClick={closeModal} style={styles.modalClose}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} style={styles.input} />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Durasi Menit *</label>
                <input
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  style={styles.input}
                  inputMode="numeric"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Harga (Preview)</label>
                <input
                  value={pricePreview}
                  style={{ ...styles.input, ...styles.inputReadonly }}
                  inputMode="numeric"
                  readOnly
                  placeholder={isSuperAdmin ? "Harga akan dihitung oleh server" : "Harga otomatis dari penetapan harga"}
                />
                {!isSuperAdmin && (
                  <div style={styles.helper}>
                    {pricingReady
                      ? `Preview: durasi × ${formatRupiah(minutePrice)} / menit (server tetap yang menentukan)`
                      : "Penetapan harga belum ada untuk cabang ini."}
                  </div>
                )}
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={closeModal} style={styles.btnSecondary}>Close</button>
                <button type="submit" style={styles.btnPrimary} disabled={!isSuperAdmin && !pricingReady}>
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  page: { padding: 10 },
  headerRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { margin: 0, fontSize: 22, fontWeight: 900 },
  breadcrumb: { color: "#6b7280", fontSize: 12 },

  alert: { padding: "10px 12px", borderRadius: 10, marginBottom: 12, fontWeight: 800, fontSize: 13 },
  alertSuccess: { background: "#dcfce7", color: "#166534", border: "1px solid #bbf7d0" },
  alertError: { background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca" },

  card: { background: "#fff", borderRadius: 14, padding: 14, boxShadow: "0 6px 18px rgba(0,0,0,0.06)" },
  addBtn: {
    background: "#5b6cff",
    color: "#fff",
    border: "none",
    borderRadius: 999,
    padding: "10px 16px",
    fontWeight: 900,
    cursor: "pointer",
    boxShadow: "0 8px 18px rgba(91,108,255,0.25)",
    opacity: 1,
  },

  topControls: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, marginBottom: 10 },
  leftControl: { display: "flex", alignItems: "center", gap: 8 },
  rightControl: { display: "flex", alignItems: "center", gap: 8 },
  label: { fontSize: 12, fontWeight: 800, color: "#374151" },
  select: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", fontWeight: 800 },
  search: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", width: 220 },

  tableWrap: { marginTop: 6 },
  table: { width: "100%", borderCollapse: "separate", borderSpacing: 0 },
  th: { textAlign: "left", fontSize: 12, color: "#374151", padding: "12px 10px", borderBottom: "1px solid #e5e7eb" },
  thCenter: { textAlign: "center", fontSize: 12, color: "#374151", padding: "12px 10px", borderBottom: "1px solid #e5e7eb" },
  td: { padding: "14px 10px", borderBottom: "1px solid #f1f5f9", fontSize: 13, color: "#111827" },
  tdCenter: { padding: "14px 10px", borderBottom: "1px solid #f1f5f9", textAlign: "center" },
  tdMuted: { padding: 18, textAlign: "center", color: "#6b7280", fontWeight: 800 },

  actionBtn: {
    background: "#5b6cff",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "10px 14px",
    fontWeight: 900,
    cursor: "pointer",
    boxShadow: "0 8px 18px rgba(91,108,255,0.18)",
  },
  actionMenu: {
    position: "absolute",
    right: 0,
    top: "110%",
    width: 160,
    background: "#fff",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    boxShadow: "0 18px 30px rgba(0,0,0,0.10)",
    overflow: "hidden",
    zIndex: 50,
  },
  actionItem: {
    width: "100%",
    textAlign: "left",
    padding: "10px 12px",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontWeight: 800,
  },
  actionItemDanger: {
    width: "100%",
    textAlign: "left",
    padding: "10px 12px",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontWeight: 900,
    color: "#b91c1c",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.35)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
    padding: 14,
  },
  modal: { width: 520, background: "#fff", borderRadius: 12, padding: 18, boxShadow: "0 24px 55px rgba(0,0,0,0.22)" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  modalTitle: { fontWeight: 900, fontSize: 18 },
  modalClose: { border: "none", background: "transparent", fontSize: 20, cursor: "pointer", fontWeight: 900 },

  formGroup: { marginTop: 10 },
  formLabel: { display: "block", marginBottom: 6, fontWeight: 900, fontSize: 12, color: "#111827" },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #e5e7eb",
    outline: "none",
    fontWeight: 800,
  },
  inputReadonly: { background: "#eef2f7" },
  helper: { marginTop: 6, fontSize: 12, color: "#6b7280", fontWeight: 700 },

  modalFooter: { display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 },
  btnSecondary: { padding: "10px 14px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#f3f4f6", fontWeight: 900, cursor: "pointer" },
  btnPrimary: { padding: "10px 14px", borderRadius: 8, border: "none", background: "#5b6cff", color: "#fff", fontWeight: 900, cursor: "pointer" },
}

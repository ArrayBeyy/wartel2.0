import { useEffect, useMemo, useRef, useState } from "react"
import api from "../api/axios"
import { useAuth } from "../context/AuthContext"

export default function Pricings() {
  const { user } = useAuth()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // table controls
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  // modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editBranchId, setEditBranchId] = useState(null)
  const [editBranchName, setEditBranchName] = useState("")
  const [price, setPrice] = useState("")
  const [saving, setSaving] = useState(false)

  // dropdown action
  const [openActionId, setOpenActionId] = useState(null)
  const dropdownRef = useRef(null)

  const fetchData = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await api.get("/pricings")
      setRows(res.data || [])
    } catch (e) {
      setError(e?.response?.data?.message || "Gagal ambil data penetapan harga")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // close dropdown when click outside
  useEffect(() => {
    const onDocClick = (e) => {
      if (!dropdownRef.current) return
      if (!dropdownRef.current.contains(e.target)) setOpenActionId(null)
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => {
      return (
        String(r.branch_id).includes(q) ||
        (r.branch_name || "").toLowerCase().includes(q) ||
        String(r.price ?? "").includes(q)
      )
    })
  }, [rows, search])

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filtered.length / perPage)), [filtered.length, perPage])

  const paged = useMemo(() => {
    const start = (page - 1) * perPage
    return filtered.slice(start, start + perPage)
  }, [filtered, page, perPage])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
    if (page < 1) setPage(1)
  }, [page, totalPages])

  const formatRupiah = (val) => {
    const n = Number(val || 0)
    // format sederhana
    return "Rp. " + n.toLocaleString("id-ID")
  }

  const openEdit = (r) => {
    setSuccess("")
    setError("")
    setEditBranchId(r.branch_id)
    setEditBranchName(r.branch_name || "")
    setPrice(String(Number(r.price || 0)))
    setModalOpen(true)
    setOpenActionId(null)
  }

  const closeModal = () => {
    if (saving) return
    setModalOpen(false)
    setEditBranchId(null)
    setEditBranchName("")
    setPrice("")
  }

  const handleSave = async (e) => {
    e?.preventDefault()
    setError("")
    setSuccess("")

    const priceNum = Number(price)
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError("Harga tidak valid")
      return
    }

    setSaving(true)
    try {
      await api.put(`/pricings/${editBranchId}`, { price: priceNum })
      setSuccess("Harga berhasil diperbarui")
      await fetchData()
      closeModal()
    } catch (e) {
      setError(e?.response?.data?.message || "Gagal menyimpan harga")
    } finally {
      setSaving(false)
    }
  }

  const canEdit = true
  // kalau kamu mau admin biasa cuma boleh lihat:
  // const canEdit = Number(user?.role_id) === 1

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <h1 style={styles.title}>Penetapan Harga Data</h1>
        <div style={styles.breadcrumb}>
          <span style={styles.breadcrumbLink}>Home</span>
          <span style={styles.breadcrumbSep}>/</span>
          <span style={styles.breadcrumbCurrent}>Penetapan Harga</span>
        </div>
      </div>

      {error && <div style={styles.alertError}>{error}</div>}
      {success && <div style={styles.alertSuccess}>{success}</div>}

      <div style={styles.card}>
        <div style={styles.controlsRow}>
          <div style={styles.leftControls}>
            <span style={styles.controlLabel}>Tampilkan</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value))
                setPage(1)
              }}
              style={styles.select}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span style={styles.controlLabel}>data</span>
          </div>

          <div style={styles.rightControls}>
            <span style={styles.controlLabel}>Cari:</span>
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              style={styles.search}
              placeholder=""
            />
          </div>
        </div>

        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, width: 90 }}>ID</th>
                <th style={styles.th}>Nama Cabang</th>
                <th style={styles.th}>Harga</th>
                <th style={{ ...styles.th, width: 160, textAlign: "center" }}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td style={styles.td} colSpan={4}>
                    Loading...
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td style={styles.td} colSpan={4}>
                    Data tidak ditemukan
                  </td>
                </tr>
              ) : (
                paged.map((r) => (
                  <tr key={r.branch_id}>
                    <td style={styles.td}>{r.branch_id}</td>
                    <td style={styles.td}>{r.branch_name}</td>
                    <td style={styles.td}>{formatRupiah(r.price)}</td>
                    <td style={{ ...styles.td, textAlign: "center" }}>
                      <div style={styles.actionCell} ref={openActionId === r.branch_id ? dropdownRef : null}>
                        <button
                          style={styles.actionBtn}
                          onClick={() => setOpenActionId((v) => (v === r.branch_id ? null : r.branch_id))}
                          disabled={!canEdit}
                        >
                          Action <span style={{ marginLeft: 6, fontSize: 12 }}>▾</span>
                        </button>

                        {canEdit && openActionId === r.branch_id && (
                          <div style={styles.dropdown}>
                            <button style={styles.dropdownItem} onClick={() => openEdit(r)}>
                              Edit
                            </button>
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

        <div style={styles.footerRow}>
          <div style={styles.footerInfo}>
            {filtered.length === 0 ? (
              "Menampilkan 0 sampai 0 dari 0 data"
            ) : (
              <>
                Menampilkan {(page - 1) * perPage + 1} sampai {Math.min(page * perPage, filtered.length)} dari{" "}
                {filtered.length} data
              </>
            )}
          </div>

          <div style={styles.pagination}>
            <button
              style={{ ...styles.pageBtn, ...(page === 1 ? styles.pageBtnDisabled : {}) }}
              onClick={() => page > 1 && setPage(page - 1)}
              disabled={page === 1}
            >
              Sebelumnya
            </button>

            <div style={styles.pageNumber}>{page}</div>

            <button
              style={{ ...styles.pageBtn, ...(page === totalPages ? styles.pageBtnDisabled : {}) }}
              onClick={() => page < totalPages && setPage(page + 1)}
              disabled={page === totalPages}
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div style={styles.modalOverlay} onMouseDown={closeModal}>
          <div style={styles.modal} onMouseDown={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitle}>Penetapan Harga Form</div>
              <button style={styles.modalClose} onClick={closeModal} aria-label="Close">
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div style={styles.modalBody}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 8 }}>
                  Harga <span style={{ color: "#ef4444" }}>*</span>
                </div>

                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  style={styles.input}
                  placeholder="0"
                />

                <div style={{ marginTop: 10, fontSize: 12, color: "#64748b" }}>
                  Cabang: <b>{editBranchName}</b>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.btnGray} onClick={closeModal} disabled={saving}>
                  Close
                </button>
                <button type="submit" style={styles.btnPrimary} disabled={saving}>
                  {saving ? "Saving..." : "Save"}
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
  page: { width: "100%" },

  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: { margin: 0, fontSize: 26, fontWeight: 800, color: "#0f172a" },
  breadcrumb: { fontSize: 12, color: "#64748b", display: "flex", gap: 8, alignItems: "center" },
  breadcrumbLink: { color: "#2563eb", cursor: "default" },
  breadcrumbSep: { color: "#94a3b8" },
  breadcrumbCurrent: { color: "#64748b" },

  alertError: {
    background: "#fee2e2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    padding: "10px 12px",
    borderRadius: 8,
    marginBottom: 12,
    fontWeight: 700,
  },
  alertSuccess: {
    background: "#dcfce7",
    border: "1px solid #bbf7d0",
    color: "#166534",
    padding: "10px 12px",
    borderRadius: 8,
    marginBottom: 12,
    fontWeight: 700,
  },

  card: {
    background: "#fff",
    borderRadius: 8,
    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
    padding: 18,
    border: "1px solid #eef2f7",
  },

  controlsRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 12 },
  leftControls: { display: "flex", alignItems: "center", gap: 10 },
  rightControls: { display: "flex", alignItems: "center", gap: 10 },
  controlLabel: { fontSize: 13, color: "#64748b", fontWeight: 600 },

  select: { border: "1px solid #e5e7eb", borderRadius: 6, padding: "8px 10px", outline: "none", background: "#fff" },
  search: { border: "1px solid #e5e7eb", borderRadius: 6, padding: "8px 10px", outline: "none", minWidth: 220 },

  tableWrap: { width: "100%", overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    textAlign: "left",
    fontSize: 13,
    color: "#334155",
    fontWeight: 800,
    padding: "12px 10px",
    borderBottom: "1px solid #e5e7eb",
    background: "#f8fafc",
  },
  td: { padding: "14px 10px", borderBottom: "1px solid #eef2f7", color: "#0f172a", fontSize: 14 },

  actionCell: { position: "relative", display: "inline-block" },
  actionBtn: {
    background: "#5b6bff",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "10px 14px",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 8px 14px rgba(91, 107, 255, 0.22)",
  },
  dropdown: {
    position: "absolute",
    right: 0,
    top: "calc(100% + 8px)",
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    boxShadow: "0 14px 28px rgba(15,23,42,0.12)",
    minWidth: 140,
    overflow: "hidden",
    zIndex: 10,
  },
  dropdownItem: {
    width: "100%",
    textAlign: "left",
    padding: "10px 12px",
    border: "none",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 700,
    color: "#0f172a",
  },

  footerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14, gap: 12 },
  footerInfo: { fontSize: 13, color: "#64748b", fontWeight: 600 },

  pagination: { display: "flex", alignItems: "center", gap: 10 },
  pageBtn: {
    border: "1px solid #e5e7eb",
    borderRadius: 6,
    background: "#fff",
    padding: "8px 12px",
    cursor: "pointer",
    fontWeight: 800,
    color: "#5b6bff",
  },
  pageBtnDisabled: { opacity: 0.5, cursor: "not-allowed" },
  pageNumber: {
    width: 34,
    height: 34,
    borderRadius: 6,
    background: "#5b6bff",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.55)",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    paddingTop: 90,
    zIndex: 50,
  },
  modal: {
    width: 640,
    maxWidth: "calc(100% - 28px)",
    background: "#fff",
    borderRadius: 10,
    boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
    overflow: "hidden",
  },
  modalHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 18px",
    borderBottom: "1px solid #eef2f7",
  },
  modalTitle: { fontSize: 18, fontWeight: 900, color: "#334155" },
  modalClose: { border: "none", background: "transparent", fontSize: 22, cursor: "pointer", color: "#64748b" },
  modalBody: { padding: "16px 18px 6px" },
  input: { width: "100%", border: "1px solid #e5e7eb", borderRadius: 6, padding: "10px 12px", outline: "none", fontSize: 14 },
  modalFooter: { padding: "16px 18px", display: "flex", justifyContent: "flex-end", gap: 10 },
  btnGray: { border: "none", background: "#e5e7eb", color: "#334155", borderRadius: 6, padding: "10px 16px", fontWeight: 900, cursor: "pointer" },
  btnPrimary: { border: "none", background: "#5b6bff", color: "#fff", borderRadius: 6, padding: "10px 16px", fontWeight: 900, cursor: "pointer", boxShadow: "0 10px 16px rgba(91, 107, 255, 0.22)" },
}

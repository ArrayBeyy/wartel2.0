import { useEffect, useMemo, useRef, useState } from "react"
import api from "../api/axios"

export default function Roles() {
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)

  // table controls
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  // modal + form
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState("")
  const [editId, setEditId] = useState(null)
  const [saving, setSaving] = useState(false)

  // feedback
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // dropdown action (per row)
  const [openActionId, setOpenActionId] = useState(null)
  const dropdownRef = useRef(null)

  const fetchRoles = async () => {
    setLoading(true)
    setError("")
    try {
      // backend kamu: app.use("/api/roles", roleRoutes)
      // axios baseURL: http://localhost:5000/api
      // jadi ini akan hit: GET http://localhost:5000/api/roles
      const res = await api.get("/roles")
      setRoles(res.data || [])
    } catch (e) {
      const msg = e?.response?.data?.message || "Gagal ambil data roles"
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRoles()
  }, [])

useEffect(() => {
  const onDocClick = (e) => {
    if (!dropdownRef.current) {
      setOpenActionId(null)
      return
    }
    if (!dropdownRef.current.contains(e.target)) {
      setOpenActionId(null)
    }
  }

  // pakai click + capture agar lebih stabil dan tidak mendahului klik item
  document.addEventListener("click", onDocClick, true)
  return () => document.removeEventListener("click", onDocClick, true)
}, [])


  // search filter
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return roles
    return roles.filter(
      (r) => String(r.id).includes(q) || (r.name || "").toLowerCase().includes(q)
    )
  }, [roles, search])

  // pagination
  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filtered.length / perPage))
  }, [filtered.length, perPage])

  const paged = useMemo(() => {
    const start = (page - 1) * perPage
    return filtered.slice(start, start + perPage)
  }, [filtered, page, perPage])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
    if (page < 1) setPage(1)
  }, [page, totalPages])

  // open modal add
  const openAdd = () => {
    setError("")
    setSuccess("")
    setEditId(null)
    setName("")
    setModalOpen(true)
  }

  // open modal edit
  const openEdit = (role) => {
    setError("")
    setSuccess("")
    setEditId(role.id)
    setName(role.name || "")
    setModalOpen(true)
    setOpenActionId(null)
  }

  // close modal
  const closeModal = () => {
    if (saving) return
    setModalOpen(false)
    setEditId(null)
    setName("")
  }

  // save (create/update) -> masuk DB
  const handleSave = async (e) => {
    e?.preventDefault()
    setError("")
    setSuccess("")

    const payloadName = name.trim()
    if (!payloadName) {
      setError("Name wajib diisi")
      return
    }

    setSaving(true)
    try {
      if (editId) {
        await api.put(`/roles/${editId}`, { name: payloadName })
        setSuccess("Role berhasil diupdate")
      } else {
        await api.post("/roles", { name: payloadName })
        setSuccess("Role berhasil ditambahkan")
      }

      await fetchRoles()
      closeModal()
    } catch (e) {
      const msg = e?.response?.data?.message || "Gagal simpan role"
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  // delete -> masuk DB
  const handleDelete = async (role) => {
    setOpenActionId(null)
    setError("")
    setSuccess("")

    const ok = window.confirm(`Hapus role "${role.name}"?`)
    if (!ok) return

    try {
      await api.delete(`/roles/${role.id}`)
      setSuccess("Role berhasil dihapus")
      await fetchRoles()
    } catch (e) {
      const msg = e?.response?.data?.message || "Gagal hapus role"
      setError(msg)
    }
  }

  return (
    <div style={styles.page}>
      {/* Title + breadcrumb */}
      <div style={styles.headerRow}>
        <h1 style={styles.title}>Role Data</h1>
        <div style={styles.breadcrumb}>
          <span style={styles.breadcrumbLink}>Home</span>
          <span style={styles.breadcrumbSep}>/</span>
          <span style={styles.breadcrumbCurrent}>Role</span>
        </div>
      </div>

      {/* Alerts */}
      {(error || success) && (
        <div style={styles.alertRow}>
          {error ? <div style={styles.alertError}>{error}</div> : null}
          {success ? <div style={styles.alertSuccess}>{success}</div> : null}
        </div>
      )}

      <div style={styles.card}>
        {/* Toolbar: Add */}
        <div style={styles.toolbarTop}>
          <button style={styles.addBtn} onClick={openAdd}>
            + Add
          </button>
        </div>

        {/* Table controls */}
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

        {/* Table */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, width: 90 }}>ID</th>
                <th style={styles.th}>Nama</th>
                <th style={{ ...styles.th, width: 160, textAlign: "center" }}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td style={styles.td} colSpan={3}>
                    Loading...
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td style={styles.td} colSpan={3}>
                    Data tidak ditemukan
                  </td>
                </tr>
              ) : (
                paged.map((r) => (
                  <tr key={r.id}>
                    <td style={styles.td}>{r.id}</td>
                    <td style={styles.td}>{r.name}</td>
                    <td style={{ ...styles.td, textAlign: "center" }}>
                      <div style={styles.actionCell} ref={openActionId === r.id ? dropdownRef : null}>
                        <button
                          type="button"
                          style={styles.actionBtn}
                          onClick={() => setOpenActionId((v) => (v === r.id ? null : r.id))}
                        >
                          Action <span style={{ marginLeft: 6, fontSize: 12 }}>▾</span>
                        </button>

                        {openActionId === r.id && (
                          <div style={styles.dropdown}>
                            <button type="button" style={styles.dropdownItem} onClick={() => openEdit(r)}>
                              Edit
                            </button>
                            <button
                              type="button"
                              style={styles.dropdownItemDanger}
                              onClick={() => handleDelete(r)}
                            >
                              Delete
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

        {/* Footer: info + pagination */}
        <div style={styles.footerRow}>
          <div style={styles.footerInfo}>
            {filtered.length === 0 ? (
              "Menampilkan 0 sampai 0 dari 0 data"
            ) : (
              <>
                Menampilkan {(page - 1) * perPage + 1} sampai{" "}
                {Math.min(page * perPage, filtered.length)} dari {filtered.length} data
              </>
            )}
          </div>

          <div style={styles.pagination}>
            <button
              type="button"
              style={{ ...styles.pageBtn, ...(page === 1 ? styles.pageBtnDisabled : {}) }}
              onClick={() => page > 1 && setPage(page - 1)}
              disabled={page === 1}
            >
              Sebelumnya
            </button>

            <div style={styles.pageNumber}>{page}</div>

            <button
              type="button"
              style={{ ...styles.pageBtn, ...(page === totalPages ? styles.pageBtnDisabled : {}) }}
              onClick={() => page < totalPages && setPage(page + 1)}
              disabled={page === totalPages}
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div style={styles.modalOverlay} onMouseDown={closeModal}>
          <div style={styles.modal} onMouseDown={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitle}>Role Form</div>
              <button type="button" style={styles.modalClose} onClick={closeModal} aria-label="Close">
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div style={styles.modalBody}>
                <label style={styles.label}>
                  Name <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={styles.input}
                  placeholder=""
                  autoFocus
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.btnGray} onClick={closeModal} disabled={saving}>
                  Close
                </button>
                <button type="submit" style={styles.btnPrimary} disabled={saving || !name.trim()}>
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
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: 800,
    color: "#0f172a",
  },
  breadcrumb: {
    fontSize: 12,
    color: "#64748b",
    display: "flex",
    gap: 8,
    alignItems: "center",
  },
  breadcrumbLink: { color: "#2563eb", cursor: "default" },
  breadcrumbSep: { color: "#94a3b8" },
  breadcrumbCurrent: { color: "#64748b" },

  alertRow: { marginBottom: 12, display: "flex", flexDirection: "column", gap: 8 },
  alertError: {
    padding: "10px 12px",
    borderRadius: 8,
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    fontWeight: 700,
  },
  alertSuccess: {
    padding: "10px 12px",
    borderRadius: 8,
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#065f46",
    fontWeight: 800,
  },

  card: {
    background: "#fff",
    borderRadius: 8,
    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
    padding: 18,
    border: "1px solid #eef2f7",
  },

  toolbarTop: { display: "flex", justifyContent: "flex-start", marginBottom: 14 },
  addBtn: {
    background: "#5b6bff",
    color: "#fff",
    border: "none",
    borderRadius: 999,
    padding: "10px 16px",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 8px 16px rgba(91, 107, 255, 0.25)",
  },

  controlsRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 12,
  },
  leftControls: { display: "flex", alignItems: "center", gap: 10 },
  rightControls: { display: "flex", alignItems: "center", gap: 10 },
  controlLabel: { fontSize: 13, color: "#64748b", fontWeight: 600 },

  select: {
    border: "1px solid #e5e7eb",
    borderRadius: 6,
    padding: "8px 10px",
    outline: "none",
    background: "#fff",
  },
  search: {
    border: "1px solid #e5e7eb",
    borderRadius: 6,
    padding: "8px 10px",
    outline: "none",
    minWidth: 220,
  },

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
  td: {
    padding: "14px 10px",
    borderBottom: "1px solid #eef2f7",
    color: "#0f172a",
    fontSize: 14,
  },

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
  dropdownItemDanger: {
    width: "100%",
    textAlign: "left",
    padding: "10px 12px",
    border: "none",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 800,
    color: "#ef4444",
  },

  footerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    gap: 12,
  },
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

  // modal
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
  modalClose: {
    border: "none",
    background: "transparent",
    fontSize: 22,
    cursor: "pointer",
    color: "#64748b",
  },
  modalBody: { padding: "16px 18px 6px" },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 800,
    color: "#334155",
    marginBottom: 8,
  },
  input: {
    width: "100%",
    border: "1px solid #e5e7eb",
    borderRadius: 6,
    padding: "10px 12px",
    outline: "none",
    fontSize: 14,
  },
  modalFooter: {
    padding: "16px 18px",
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
  },
  btnGray: {
    border: "none",
    background: "#e5e7eb",
    color: "#334155",
    borderRadius: 6,
    padding: "10px 16px",
    fontWeight: 900,
    cursor: "pointer",
  },
  btnPrimary: {
    border: "none",
    background: "#5b6bff",
    color: "#fff",
    borderRadius: 6,
    padding: "10px 16px",
    fontWeight: 900,
    cursor: "pointer",
    boxShadow: "0 10px 16px rgba(91, 107, 255, 0.22)",
  },
}

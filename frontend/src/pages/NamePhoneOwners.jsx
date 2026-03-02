import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./namePhoneOwners.css";

export default function NamePhoneOwners() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);

  // modal state
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("create"); // create | edit
  const [editId, setEditId] = useState(null);

  // form
  const [name, setName] = useState("");

  const fetchRows = async () => {
    const res = await api.get("/name-phone-owners");
    setRows(res.data);
  };

  useEffect(() => {
    fetchRows();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return rows;
    return rows.filter((r) => {
      return (
        String(r.id).includes(q) ||
        (r.name || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search]);

  const visible = filtered.slice(0, pageSize);

  const openCreate = () => {
    setMode("create");
    setEditId(null);
    setName("");
    setOpen(true);
  };

  const openEdit = (row) => {
    setMode("edit");
    setEditId(row.id);
    setName(row.name || "");
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
  };

  const submit = async (e) => {
    e.preventDefault();

    const clean = name.trim();
    if (!clean) return alert("Nama wajib diisi");

    try {
      if (mode === "create") {
        await api.post("/name-phone-owners", { name: clean });
      } else {
        await api.put(`/name-phone-owners/${editId}`, { name: clean });
      }

      closeModal();
      await fetchRows();
    } catch (err) {
      alert(err?.response?.data?.message || "Terjadi kesalahan");
    }
  };

  const onDelete = async (row) => {
    if (!window.confirm(`Hapus pemilik nomor: ${row.name}?`)) return;

    try {
      await api.delete(`/name-phone-owners/${row.id}`);
      await fetchRows();
    } catch (err) {
      alert(err?.response?.data?.message || "Gagal menghapus");
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2 className="page-title">Pemilik Nomor Data</h2>
          <div className="page-subtitle">Home / Pemilik Nomor</div>
        </div>

        <button className="btn-primary-soft" onClick={openCreate}>
          + Add
        </button>
      </div>

      <div className="card">
        <div className="table-toolbar">
          <div className="left">
            <span className="label">Tampilkan</span>
            <select
              className="select"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="label">data</span>
          </div>

          <div className="right">
            <span className="label">Cari:</span>
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama / id"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 80 }}>ID</th>
                <th>Nama</th>
                <th style={{ width: 160, textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td className="strong">{r.name}</td>
                  <td style={{ textAlign: "right" }}>
                    <div className="actions">
                      <button className="btn-action" onClick={() => openEdit(r)}>
                        Edit
                      </button>
                      <button className="btn-danger" onClick={() => onDelete(r)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {visible.length === 0 && (
                <tr>
                  <td colSpan={3} className="empty">
                    Data tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {open && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="modal-title">
                  {mode === "create" ? "Pemilik Nomor Form" : "Edit Pemilik Nomor"}
                </div>
                <div className="modal-subtitle">
                  Isi nama pemilik nomor. (Nanti voucher akan terikat ke ID ini)
                </div>
              </div>
              <button className="icon-btn" onClick={closeModal}>
                ✕
              </button>
            </div>

            <form onSubmit={submit} className="modal-body">
              <label className="field">
                <span>Nama *</span>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Joko / Customer A"
                  autoFocus
                />
              </label>

              <div className="modal-foot">
                <button type="button" className="btn-ghost" onClick={closeModal}>
                  Close
                </button>
                <button type="submit" className="btn-primary">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

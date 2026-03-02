import { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/axios";
import "./vouchers.css";

export default function PhoneNumbers() {
  const [rows, setRows] = useState([]);
  const [owners, setOwners] = useState([]);

  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("create"); // create | edit
  const [editId, setEditId] = useState(null);

  // negara/kode telp
  const COUNTRY_OPTIONS = [
    { code: "ID", dial: "+62", name: "Indonesia (+62)" },
    { code: "MY", dial: "+60", name: "Malaysia (+60)" },
    { code: "SG", dial: "+65", name: "Singapore (+65)" },
    { code: "US", dial: "+1", name: "USA (+1)" },
  ];

  const [form, setForm] = useState({
    name_phone_owner_id: "",
    target_name: "",
    country_code: "ID",
    dial_code: "+62",
    phone_number: "",
  });

  const [openActionId, setOpenActionId] = useState(null);
  const actionWrapRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const fetchRows = async () => {
    setLoading(true);
    setErrMsg("");
    try {
      const res = await api.get("/phone-numbers", { params: { q: "" } });
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || "Gagal load phone numbers";
      setRows([]);
      setErrMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const fetchOwners = async () => {
    try {
      const res = await api.get("/name-phone-owners");
      setOwners(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      // jangan crash halaman hanya karena owners gagal
      setOwners([]);
      setErrMsg((prev) => prev || (e?.response?.data?.message || "Gagal load owners"));
    }
  };

  useEffect(() => {
    fetchRows();
    fetchOwners();
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (!actionWrapRef.current) return;
      if (!actionWrapRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return rows;
    return rows.filter((r) => {
      return (
        String(r.id).includes(q) ||
        (r.owner_name || "").toLowerCase().includes(q) ||
        (r.target_name || "").toLowerCase().includes(q) ||
        String(r.phone_number || "").toLowerCase().includes(q) ||
        String(r.phone_e164 || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search]);

  const visible = filtered.slice(0, pageSize);

  const openCreate = () => {
    setMode("create");
    setEditId(null);
    setForm({
      name_phone_owner_id: "",
      target_name: "",
      country_code: "ID",
      dial_code: "+62",
      phone_number: "",
    });
    setOpen(true);
    setOpenActionId(null);
  };

  const openEdit = (row) => {
    setMode("edit");
    setEditId(row.id);

    // fallback: kalau DB belum simpan country_code/dial_code, default ID +62
    const cc = row.country_code || "ID";
    const found = COUNTRY_OPTIONS.find((x) => x.code === cc);
    const dial = found?.dial || "+62";

    setForm({
      name_phone_owner_id: String(row.name_phone_owner_id),
      target_name: row.target_name || "",
      country_code: cc,
      dial_code: dial,
      phone_number: row.phone_number || "",
    });

    setOpen(true);
    setOpenActionId(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrMsg("");

    if (!form.name_phone_owner_id) return alert("Pilih nama pemilik dulu");
    if (!form.target_name.trim()) return alert("Nama tujuan wajib diisi");
    if (!String(form.phone_number).trim()) return alert("Nomor telepon wajib diisi");
    if (!String(form.dial_code).trim()) return alert("Kode negara wajib diisi");

    try {
      const payload = {
        name_phone_owner_id: Number(form.name_phone_owner_id),
        target_name: form.target_name.trim(),
        country_code: String(form.country_code || "ID").toUpperCase(),
        dial_code: String(form.dial_code).trim(), // "+62"
        phone_number: String(form.phone_number).trim(), // "0812..." bebas, BE normalize
      };

      if (mode === "create") {
        await api.post("/phone-numbers", payload);
      } else {
        await api.put(`/phone-numbers/${editId}`, payload);
      }

      setOpen(false);
      await fetchRows();
    } catch (e2) {
      const msg = e2?.response?.data?.message || "Gagal simpan data";
      setErrMsg(msg);
      alert(msg);
    }
  };

  const onDelete = async (row) => {
    if (!window.confirm(`Hapus nomor ${row.phone_number} ?`)) return;
    try {
      await api.delete(`/phone-numbers/${row.id}`);
      setOpenActionId(null);
      await fetchRows();
    } catch (e) {
      alert(e?.response?.data?.message || "Gagal hapus data");
    }
  };

  const onChangeCountry = (countryCode) => {
    const opt = COUNTRY_OPTIONS.find((x) => x.code === countryCode);
    setForm((p) => ({
      ...p,
      country_code: opt?.code || "ID",
      dial_code: opt?.dial || "+62",
    }));
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2 className="page-title">Nomor Pengguna Data</h2>
          <div className="page-subtitle">Home / Nomor Pengguna</div>
        </div>

        <button className="btn-primary-soft" onClick={openCreate}>
          + Add
        </button>
      </div>

      {errMsg && (
        <div style={{ marginBottom: 12, padding: 12, borderRadius: 10, border: "1px solid rgba(239,68,68,.35)", background: "rgba(239,68,68,.08)" }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Terjadi error</div>
          <div style={{ fontSize: 13, opacity: 0.9 }}>{errMsg}</div>
          <div style={{ marginTop: 10 }}>
            <button className="btn-action" onClick={fetchRows}>Coba Load Lagi</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-toolbar">
          <div className="left">
            <span className="label">Tampilkan</span>
            <select className="select" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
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
              placeholder="Pemilik / tujuan / nomor"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th>Nama Pemilik</th>
                <th>Nama Tujuan</th>
                <th>Nomor Telepon</th>
                <th style={{ width: 220 }}>E.164</th>
                <th style={{ width: 160, textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty">Loading...</td>
                </tr>
              ) : (
                <>
                  {visible.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td className="strong">{r.owner_name}</td>
                      <td>{r.target_name}</td>
                      <td className="mono">{r.phone_number}</td>
                      <td className="mono">{r.phone_e164 || "-"}</td>
                      <td style={{ textAlign: "right", position: "relative" }}>
                        <div className="action-wrap" ref={actionWrapRef}>
                          <button
                            className="btn-action"
                            onClick={() => setOpenActionId(openActionId === r.id ? null : r.id)}
                          >
                            Action ▾
                          </button>

                          {openActionId === r.id && (
                            <div className="action-menu">
                              <button className="action-item" onClick={() => openEdit(r)}>
                                Edit
                              </button>
                              <button className="action-item" onClick={() => onDelete(r)}>
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={6} className="empty">
                        Data nomor pengguna tidak ditemukan.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="modal-title">
                  {mode === "create" ? "Nomor Pengguna Form" : "Edit Nomor Pengguna"}
                </div>
                <div className="modal-subtitle">Isi pemilik, tujuan, dan nomor telepon.</div>
              </div>
              <button className="icon-btn" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={onSubmit} className="modal-body">
              <label className="field">
                <span>Nama Pemilik *</span>
                <select
                  className="input"
                  value={form.name_phone_owner_id}
                  onChange={(e) => setForm((p) => ({ ...p, name_phone_owner_id: e.target.value }))}
                >
                  <option value="">Pilih Nama Pemilik</option>
                  {owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ height: 12 }} />

              <label className="field">
                <span>Nama Tujuan *</span>
                <input
                  className="input"
                  value={form.target_name}
                  onChange={(e) => setForm((p) => ({ ...p, target_name: e.target.value }))}
                  placeholder="Contoh: Keluarga"
                />
              </label>

              <div style={{ height: 12 }} />

              <label className="field">
                <span>Negara / Kode Telepon *</span>
                <select
                  className="input"
                  value={form.country_code}
                  onChange={(e) => onChangeCountry(e.target.value)}
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ height: 12 }} />

              <label className="field">
                <span>Nomor Telepon *</span>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    className="input"
                    style={{ width: 120 }}
                    value={form.dial_code}
                    onChange={(e) => setForm((p) => ({ ...p, dial_code: e.target.value }))}
                    placeholder="+62"
                  />
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    value={form.phone_number}
                    onChange={(e) => setForm((p) => ({ ...p, phone_number: e.target.value }))}
                    placeholder="Contoh: 0812xxxx / 812xxxx"
                  />
                </div>
                <div style={{ marginTop: 6, fontSize: 12, opacity: 0.75 }}>
                  Backend akan normalisasi ke format E.164 untuk kebutuhan whitelist Kotlin.
                </div>
              </label>

              <div className="modal-foot">
                <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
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

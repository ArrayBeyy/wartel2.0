import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./topUps.css";

export default function TopUps() {
  const [rows, setRows] = useState([]);
  const [packages, setPackages] = useState([]);

  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);

  // modal
  const [open, setOpen] = useState(false);

  // form
  const [voucherCode, setVoucherCode] = useState("");
  const [packageId, setPackageId] = useState("");

  const fetchTopUps = async () => {
    const res = await api.get("/top-ups");
    setRows(res.data);
  };

  const fetchPackages = async () => {
    const res = await api.get("/packages");
    setPackages(res.data);
  };

  useEffect(() => {
    fetchTopUps();
    fetchPackages();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return rows;

    return rows.filter((r) => {
      return (
        String(r.id).includes(q) ||
        (r.owner_name || "").toLowerCase().includes(q) ||
        (r.voucher_code || "").toLowerCase().includes(q) ||
        (r.package_name || "").toLowerCase().includes(q) ||
        String(r.amount || "").includes(q)
      );
    });
  }, [rows, search]);

  const visible = filtered.slice(0, pageSize);

  const openCreate = () => {
    setVoucherCode("");
    setPackageId("");
    setOpen(true);
  };

  const closeModal = () => setOpen(false);

  const submit = async (e) => {
    e.preventDefault();

    const code = voucherCode.trim().toUpperCase();
    if (!code) return alert("Kode voucher wajib diisi");
    if (!packageId) return alert("Pilih paket dulu");

    try {
      await api.post("/top-ups", {
        voucher_code: code,
        package_id: Number(packageId),
      });

      closeModal();
      fetchTopUps();
    } catch (err) {
      alert(err?.response?.data?.message || "Gagal top up");
    }
  };

  const formatRupiah = (n) => {
    const x = Number(n || 0);
    return x.toLocaleString("id-ID");
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2 className="page-title">Top Up Data</h2>
          <div className="page-subtitle">Home / Top Up</div>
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
              placeholder="Nama / kode / paket / nominal"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th>Nama Owner</th>
                <th style={{ width: 120 }}>Kode</th>
                <th>Paket</th>
                <th style={{ width: 140 }}>Nominal</th>
                <th style={{ width: 120 }}>Durasi</th>
                <th style={{ width: 130 }}>Status</th>
                <th style={{ width: 180 }}>Tanggal</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td className="strong">{r.owner_name}</td>
                  <td className="mono">{r.voucher_code}</td>
                  <td>{r.package_name || "-"}</td>
                  <td>Rp. {formatRupiah(r.amount)}</td>
                  <td>{r.minutes ? `${r.minutes} menit` : "-"}</td>
                  <td>
                    <span className={`pill ${r.status === "applied" ? "pill-ok" : "pill-info"}`}>
                      {r.status || "-"}
                    </span>
                  </td>
                  <td>{r.created_at ? new Date(r.created_at).toLocaleString("id-ID") : "-"}</td>
                </tr>
              ))}

              {visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty">
                    Data top up tidak ditemukan.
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
                <div className="modal-title">Top Up Form</div>
                <div className="modal-subtitle">
                  Masukkan kode voucher dan pilih paket. Sistem akan simpan histori top up.
                </div>
              </div>
              <button className="icon-btn" onClick={closeModal}>
                ✕
              </button>
            </div>

            <form onSubmit={submit} className="modal-body">
              <label className="field">
                <span>Kode Voucher *</span>
                <input
                  className="input w-full"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="Contoh: 7OOMIZ"
                  autoFocus
                />
                <small className="hint">Kode ini didapat dari QR voucher.</small>
              </label>

              <label className="field" style={{ marginTop: 12 }}>
                <span>Pilih Paket *</span>
                <select
                  className="input w-full"
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                >
                  <option value="">Pilih Paket</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <small className="hint">
                  Nominal dan durasi akan mengikuti data paket (snapshot ke histori top up).
                </small>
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

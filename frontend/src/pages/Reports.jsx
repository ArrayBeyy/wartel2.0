import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./reports.css";

export default function Reports() {
  const [rows, setRows] = useState([]);
  const [pageSize, setPageSize] = useState(10);
  const [q, setQ] = useState("");

  // YYYY-MM-DD
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const fetchData = async () => {
    const res = await api.get("/reports", {
      params: { start: start || undefined, end: end || undefined, q: q || undefined },
    });
    setRows(res.data);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return rows;
    return rows.filter((r) => {
      return (
        String(r.id).includes(s) ||
        (r.customer_name || "").toLowerCase().includes(s) ||
        (r.package_name || "").toLowerCase().includes(s) ||
        (r.voucher_code || "").toLowerCase().includes(s) ||
        (r.transaction_code || "").toLowerCase().includes(s)
      );
    });
  }, [rows, q]);

  const visible = filtered.slice(0, pageSize);

  const downloadFile = async (type) => {
    // type: "excel" | "pdf"
    const url = `/reports/export/${type}`;
    const res = await api.get(url, {
      params: { start: start || undefined, end: end || undefined, q: q || undefined },
      responseType: "blob",
    });

    const blob = new Blob([res.data]);
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);

    const ext = type === "excel" ? "xlsx" : "pdf";
    link.download = `laporan_${start || "all"}_${end || "all"}.${ext}`;
    link.click();
    window.URL.revokeObjectURL(link.href);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2 className="page-title">Laporan Data</h2>
          <div className="page-subtitle">Home / Laporan</div>
        </div>
      </div>

      <div className="filter-card">
        <div className="filter-row">
          <div className="field">
            <label>Mulai Dari</label>
            <input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="field">
            <label>Sampai Dari</label>
            <input type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>

          <button className="btn-primary" onClick={fetchData}>Submit</button>

          <div className="spacer" />

          <button className="btn-danger" onClick={() => downloadFile("pdf")}>Print PDF</button>
          <button className="btn-success" onClick={() => downloadFile("excel")}>Print Excel</button>
        </div>
      </div>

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
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama / voucher / transaksi" />
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th>Nama Customer</th>
                <th>Paket</th>
                <th style={{ width: 140 }}>Code Voucher</th>
                <th style={{ width: 220 }}>Code Transaksi</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td className="strong">{r.customer_name}</td>
                  <td>{r.package_name}</td>
                  <td className="mono">{r.voucher_code}</td>
                  <td className="mono">{r.transaction_code}</td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">Data laporan tidak ditemukan.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

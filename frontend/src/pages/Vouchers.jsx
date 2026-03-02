import { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/axios";
import { QRCodeCanvas } from "qrcode.react";
import "./vouchers.css";

export default function Vouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [owners, setOwners] = useState([]);

  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);

  const [open, setOpen] = useState(false);
  const [selectedOwnerId, setSelectedOwnerId] = useState("");

  // dropdown action
  const [openActionId, setOpenActionId] = useState(null);
  const actionRef = useRef(null);

  const fetchVouchers = async () => {
    const res = await api.get("/vouchers");
    setVouchers(res.data);
  };

  const fetchOwners = async () => {
    const res = await api.get("/name-phone-owners");
    setOwners(res.data);
  };

  useEffect(() => {
    fetchVouchers();
    fetchOwners();
  }, []);

  // close action menu on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!actionRef.current) return;
      if (!actionRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return vouchers;

    return vouchers.filter((v) => {
      return (
        String(v.id).includes(q) ||
        (v.owner_name || "").toLowerCase().includes(q) ||
        (v.code || "").toLowerCase().includes(q)
      );
    });
  }, [vouchers, search]);

  const visible = filtered.slice(0, pageSize);

  const onCreate = async (e) => {
    e.preventDefault();
    if (!selectedOwnerId) return alert("Pilih owner dulu");

    try {
      await api.post("/vouchers", { name_phone_owner_id: Number(selectedOwnerId) });
      setOpen(false);
      setSelectedOwnerId("");
      fetchVouchers();
    } catch (err) {
      alert(err?.response?.data?.message || "Gagal membuat voucher");
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Berhasil copy");
    } catch {
      alert("Gagal copy");
    }
  };

  // PRINT: nama atas, QR besar, kode bawah
  const printVoucher = (voucher) => {
    const ownerName = voucher.owner_name || "-";
    const code = voucher.code || "-";
    const payload = `WARTEL:${code}`;

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Print Voucher</title>
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: Arial, sans-serif; color: #111; }
      .wrap { width:100%; min-height: 100vh; display:flex; align-items:center; justify-content:center; }
      .card { width: 100%; max-width: 560px; border: 2px solid #111; border-radius: 16px; padding: 18px; }
      .name { text-align:center; font-size: 22px; font-weight: 900; margin-bottom: 14px; }
      .qrbox { display:flex; justify-content:center; }
      .code { text-align:center; font-size: 20px; font-weight: 900; margin-top: 14px; letter-spacing: 2px; }
      .hint { text-align:center; font-size: 12px; opacity: 0.7; margin-top: 6px; }
      .line { height: 1px; background: #111; opacity: 0.15; margin: 14px 0; }
      .meta { font-size: 11px; opacity: 0.65; text-align:center; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="card">
        <div class="name">${escapeHtml(ownerName)}</div>
        <div class="line"></div>
        <div class="qrbox">
          <div id="qrcode"></div>
        </div>
        <div class="code">${escapeHtml(code)}</div>
        <div class="hint">Scan QR untuk verifikasi voucher</div>
        <div class="meta">ZAVAS WARTELSUSPA</div>
      </div>
    </div>

    <script>
      // Minimal QR generator via canvas (inline)
      // NOTE: kita render QR memakai library qrcode-generator kecil (inline) agar tidak perlu CDN.
    </script>

    <script>
      // Simple QR using browser canvas via 'qrcode' algorithm is not native.
      // Jadi kita pakai trik: render ulang dengan SVG data URL dari endpoint internal (opsional).
      // Karena kamu sudah render QR di React, paling stabil: render QR di tab print via embed SVG kecil dari Google Chart API? (tidak kita pakai).
      // Solusi paling stabil offline: kita kirim QR sebagai gambar lewat window.name (terlalu panjang).
      // Maka: kita generate QR pakai qrcode.react di halaman utama, lalu kita "clone" canvas ke print window.
    </script>
  </body>
</html>`;

    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return alert("Popup diblokir browser. Izinkan pop-up untuk print.");

    w.document.open();
    w.document.write(html);
    w.document.close();

    // Setelah window siap, kita buat canvas QR di window itu pakai API Canvas sederhana:
    // Cara paling reliable: kita buat canvas via QRCodeCanvas di halaman ini, ambil dataURL, kirim ke window print.
    const tempCanvas = document.createElement("canvas");

    // Buat QR kecil dulu pakai QRCodeCanvas secara programatik? tidak bisa langsung.
    // Jadi kita pakai trik: render QRCodeCanvas tersembunyi via DOM sementara.
    const holder = document.createElement("div");
    holder.style.position = "fixed";
    holder.style.left = "-99999px";
    holder.style.top = "-99999px";
    document.body.appendChild(holder);

    // Render QRCodeCanvas via React? tidak. Maka kita gunakan cara paling simple:
    // Ambil dari canvas yang sudah ada di tabel row (karena sudah dirender).
    // Kita cari canvas yang value-nya voucher code (paling aman: pakai data attribute).
    // Jadi: kita beri data-code pada qr-box (di bawah). Lalu ambil canvas-nya.
    setTimeout(() => {
      try {
        const qrCanvas = document.querySelector(`canvas[data-voucher-code="${code}"]`);
        if (!qrCanvas) {
          w.alert("QR tidak ditemukan untuk diprint. Reload halaman lalu coba lagi.");
          return;
        }

        const dataUrl = qrCanvas.toDataURL("image/png");

        const img = w.document.createElement("img");
        img.src = dataUrl;
        img.style.width = "380px";
        img.style.height = "380px";
        img.style.objectFit = "contain";

        const target = w.document.getElementById("qrcode");
        target.innerHTML = "";
        target.appendChild(img);

        w.focus();
        w.print();
        w.close();
      } catch (e) {
        console.error(e);
        alert("Gagal print voucher");
      } finally {
        document.body.removeChild(holder);
      }
    }, 300);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2 className="page-title">Voucher Data</h2>
          <div className="page-subtitle">Home / Voucher</div>
        </div>

        <button className="btn-primary-soft" onClick={() => setOpen(true)}>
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
              placeholder="Nama / kode / id"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 70 }}>ID</th>
                <th>Nama Owner</th>
                <th style={{ width: 140 }}>Kode</th>
                <th style={{ width: 160 }}>QR</th>
                <th style={{ width: 160 }}>Status</th>
                <th style={{ width: 160, textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((v) => (
                <tr key={v.id}>
                  <td>{v.id}</td>
                  <td className="strong">{v.owner_name}</td>
                  <td className="mono">{v.code}</td>

                  <td>
                    <div className="qr-box">
                      {/* penting: data-voucher-code supaya bisa diambil untuk print */}
                      <QRCodeCanvas value={`WARTEL:${v.code}`} size={84} data-voucher-code={v.code} />
                    </div>
                  </td>

                  <td>
                    <span className="pill pill-info">{v.status || "Belum Dipakai"}</span>
                  </td>

                  <td style={{ textAlign: "right", position: "relative" }}>
                    <div className="action-wrap" ref={actionRef}>
                      <button
                        className="btn-action"
                        onClick={() => setOpenActionId(openActionId === v.id ? null : v.id)}
                      >
                        Action ▾
                      </button>

                      {openActionId === v.id && (
                        <div className="action-menu">
                          <button
                            className="action-item"
                            onClick={() => {
                              setOpenActionId(null);
                              printVoucher(v);
                            }}
                          >
                            Print Voucher
                          </button>

                          <button
                            className="action-item"
                            onClick={() => {
                              setOpenActionId(null);
                              copyToClipboard(v.code);
                            }}
                          >
                            Copy Code
                          </button>

                          <button
                            className="action-item"
                            onClick={() => {
                              setOpenActionId(null);
                              copyToClipboard(`WARTEL:${v.code}`);
                            }}
                          >
                            Copy QR Payload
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
                    Data voucher tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL ADD */}
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="modal-title">Voucher Form</div>
                <div className="modal-subtitle">Buat 1 voucher untuk 1 owner (tidak bisa duplikat)</div>
              </div>
              <button className="icon-btn" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={onCreate} className="modal-body">
              <label className="field">
                <span>Nama Owner *</span>
                <select
                  className="input"
                  value={selectedOwnerId}
                  onChange={(e) => setSelectedOwnerId(e.target.value)}
                >
                  <option value="">Pilih Owner</option>
                  {owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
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

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

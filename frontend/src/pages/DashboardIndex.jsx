import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import "./dashboardIndex.css";

export default function DashboardIndex() {
  const [summary, setSummary] = useState(null);
  const [salesDaily, setSalesDaily] = useState([]);
  const [loading, setLoading] = useState(true);

  // Ambil role_id dari localStorage (sesuaikan dengan sistem kamu)
  const roleId = Number(localStorage.getItem("role_id") || 0);
  const isSuperAdmin = roleId === 1;

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [sumRes, salesRes] = await Promise.all([
        api.get("/dashboard/summary"),
        api.get("/dashboard/sales-daily?days=14"),
      ]);
      setSummary(sumRes.data);
      setSalesDaily(salesRes.data);
    } catch (err) {
      alert(err?.response?.data?.message || "Gagal memuat dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const pieRoleData = useMemo(() => {
    if (!summary?.usersByRole) return [];
    return summary.usersByRole.map((x) => ({ name: x.role_name, value: Number(x.total) }));
  }, [summary]);

  const formatRupiah = (n) => {
    const x = Number(n || 0);
    return x.toLocaleString("id-ID");
  };

  if (loading) {
    return (
      <div className="dash-page">
        <div className="dash-head">
          <h2 className="dash-title">Dashboard</h2>
          <div className="dash-subtitle">Memuat data...</div>
        </div>
        <div className="skeleton-grid">
          <div className="sk-card" />
          <div className="sk-card" />
          <div className="sk-card" />
          <div className="sk-chart" />
          <div className="sk-chart" />
        </div>
      </div>
    );
  }

  return (
    <div className="dash-page">
      <div className="dash-head">
        <div>
          <h2 className="dash-title">Dashboard</h2>
          <div className="dash-subtitle">
            Ringkasan & grafik penjualan harian
          </div>
        </div>

        <button className="dash-refresh" onClick={fetchAll}>
          Refresh
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="kpi-grid">
        {isSuperAdmin ? (
          <>
            <KpiCard title="Cabang" value={summary?.branches ?? 0} note="Total cabang terdaftar" />
            <KpiCard title="Pengguna" value={summary?.users ?? 0} note="Total user aktif di sistem" />
            <KpiCard title="Role" value={summary?.roles ?? 0} note="Jenis role tersedia" />
            <KpiCard title="Pemilik Nomor" value={summary?.owners ?? 0} note="Total name_phone_owners" />
          </>
        ) : (
          <>
            <KpiCard title="Pemilik Nomor" value={summary?.owners ?? 0} note="Total name_phone_owners" />
            <KpiCard title="Top Up (14 hari)" value={`Rp ${formatRupiah(summary?.sales14Days ?? 0)}`} note="Akumulasi top up" />
          </>
        )}
      </div>

      {/* CHARTS */}
      <div className="chart-grid">
        {/* Sales Daily */}
        <div className="card chart-card">
          <div className="card-head">
            <div>
              <div className="card-title">Penjualan Harian</div>
              <div className="card-subtitle">Akumulasi top up per hari (14 hari)</div>
            </div>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesDaily}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="total_amount" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Super Admin extra charts */}
        {isSuperAdmin ? (
          <>
            <div className="card chart-card">
              <div className="card-head">
                <div>
                  <div className="card-title">Distribusi Pengguna per Role</div>
                  <div className="card-subtitle">Komposisi pengguna berdasarkan role</div>
                </div>
              </div>

              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={pieRoleData} dataKey="value" nameKey="name" outerRadius={110} label>
                      {pieRoleData.map((_, i) => (
                        <Cell key={i} />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card chart-card">
              <div className="card-head">
                <div>
                  <div className="card-title">Ringkasan Entitas</div>
                  <div className="card-subtitle">Perbandingan cepat (bar chart)</div>
                </div>
              </div>

              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[
                      { name: "Cabang", value: summary?.branches ?? 0 },
                      { name: "Users", value: summary?.users ?? 0 },
                      { name: "Role", value: summary?.roles ?? 0 },
                      { name: "Owners", value: summary?.owners ?? 0 },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        ) : (
          <div className="card chart-card">
            <div className="card-head">
              <div>
                <div className="card-title">Ringkasan</div>
                <div className="card-subtitle">KPI & tren penjualan sudah cukup untuk admin</div>
              </div>
            </div>

            <div className="quick-note">
              Fokus admin: kelola pemilik nomor, voucher, dan top up. Grafik di kiri menampilkan tren harian.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({ title, value, note }) {
  return (
    <div className="kpi-card">
      <div className="kpi-title">{title}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-note">{note}</div>
    </div>
  );
}

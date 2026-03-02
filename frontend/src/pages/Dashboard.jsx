import { useState } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function Dashboard() {
  const { user, logout, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // sidebar accordions
  const [openHalaman, setOpenHalaman] = useState(true)
  const [openMgmt, setOpenMgmt] = useState(true)

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  // saat auth masih loading, jangan render menu dulu
  if (loading) return <div style={{ padding: 20 }}>Loading...</div>
  if (!user) return <div style={{ padding: 20 }}>Loading user...</div>

  // fallback nama/role (karena backend kadang kirim role vs role_name)
  const roleName = user.role_name || user.role || "-"
  const isSuperAdmin = Number(user.role_id) === 1

  const isActive = (path) => location.pathname === path

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <h2 style={styles.logo}>ZAVAS WARTELSUSPAS</h2>

        <div style={styles.userCard}>
          <div style={styles.userName}>{user.name || "User"}</div>
          <div style={styles.userRole}>Role: {roleName}</div>
        </div>

        <button onClick={handleLogout} style={styles.logoutBtn}>
          Logout
        </button>

        {/* ===== Menu: Halaman ===== */}
        <div style={styles.section}>
          <button
            type="button"
            style={styles.sectionHeader}
            onClick={() => setOpenHalaman((v) => !v)}
          >
            <span>Halaman</span>
            <span style={styles.chev}>{openHalaman ? "▾" : "▸"}</span>
          </button>

          {openHalaman && (
            <div style={styles.menuList}>
              <Link
                to="/dashboard/pricings"
                style={{ ...styles.menuItem, ...(isActive("/dashboard/pricings") ? styles.menuActive : {}) }}
              >
                Penetapan Harga
              </Link>

              <Link
                to="/dashboard/packages"
                style={{ ...styles.menuItem, ...(isActive("/dashboard/packages") ? styles.menuActive : {}) }}
              >
                Paket
              </Link>

              <Link
                to="/dashboard/vouchers"
                style={{ ...styles.menuItem, ...(isActive("/dashboard/vouchers") ? styles.menuActive : {}) }}
              >
                Voucher
              </Link>

              <Link
                to="/dashboard/top-ups"
                style={{ ...styles.menuItem, ...(isActive("/dashboard/top-ups") ? styles.menuActive : {}) }}
              >
                Top Up
              </Link>

              <Link
                to="/dashboard/reports"
                style={{ ...styles.menuItem, ...(isActive("/dashboard/reports") ? styles.menuActive : {}) }}
              >
                Laporan
              </Link>

              <Link
                to="/dashboard/phone-numbers"
                style={{ ...styles.menuItem, ...(isActive("/dashboard/phone-numbers") ? styles.menuActive : {}) }}
              >
                Nomor pengguna
              </Link>

              <Link
                to="/dashboard/name-phone-owners"
                style={{
                  ...styles.menuItem,
                  ...(isActive("/dashboard/name-phone-owners") ? styles.menuActive : {}),
                }}
              >
                Pemilik Nomor
              </Link>
            </div>
          )}
        </div>

        {/* ===== Menu: Management Cabang (Super Admin only) ===== */}
        {isSuperAdmin && (
          <div style={styles.section}>
            <button
              type="button"
              style={styles.sectionHeader}
              onClick={() => setOpenMgmt((v) => !v)}
            >
              <span>Management Cabang</span>
              <span style={styles.chev}>{openMgmt ? "▾" : "▸"}</span>
            </button>

            {openMgmt && (
              <div style={styles.menuList}>
                <Link
                  to="/dashboard/roles"
                  style={{ ...styles.menuItem, ...(isActive("/dashboard/roles") ? styles.menuActive : {}) }}
                >
                  Role
                </Link>

                <Link
                  to="/dashboard/branches"
                  style={{ ...styles.menuItem, ...(isActive("/dashboard/branches") ? styles.menuActive : {}) }}
                >
                  Cabang
                </Link>

                <Link
                  to="/dashboard/users"
                  style={{ ...styles.menuItem, ...(isActive("/dashboard/users") ? styles.menuActive : {}) }}
                >
                  Pengguna
                </Link>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}

const styles = {
  container: {
    display: "flex",
    minHeight: "100vh",
    fontFamily: "Poppins, sans-serif",
    background: "#eafff4",
  },
  sidebar: {
    width: 250,
    background: "#065f46",
    color: "#fff",
    padding: "16px 14px",
  },
  logo: {
    margin: "0 0 14px",
    fontSize: 16,
    fontWeight: 900,
    letterSpacing: 0.3,
  },
  userCard: {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 10,
    padding: "12px 12px",
    marginBottom: 10,
  },
  userName: { fontWeight: 900, fontSize: 13, marginBottom: 6 },
  userRole: { fontWeight: 600, fontSize: 12, opacity: 0.9 },

  logoutBtn: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "none",
    cursor: "pointer",
    fontWeight: 900,
    background: "#ffffff",
    color: "#065f46",
    marginBottom: 14,
  },

  section: { marginTop: 10 },
  sectionHeader: {
    width: "100%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "#fff",
    padding: "10px 12px",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: 900,
  },
  chev: { fontSize: 14, opacity: 0.9 },

  menuList: {
    marginTop: 8,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  menuItem: {
    textDecoration: "none",
    color: "#eafff4",
    background: "rgba(0,0,0,0.10)",
    border: "1px solid rgba(255,255,255,0.12)",
    padding: "10px 12px",
    borderRadius: 10,
    fontWeight: 800,
    fontSize: 13,
  },
  menuActive: {
    background: "#d1fae5",
    color: "#065f46",
    border: "1px solid rgba(255,255,255,0.0)",
  },

  main: {
    flex: 1,
    padding: 18,
  },
}
  
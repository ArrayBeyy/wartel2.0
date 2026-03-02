import { NavLink, Outlet } from "react-router-dom"

const styles = {
  shell: {
    display: "flex",
    minHeight: "100vh",
    background: "#f6f7fb",
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
  },
  sidebar: {
    width: 260,
    background: "#0f172a",
    color: "#e2e8f0",
    padding: 18,
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },
  brand: {
    padding: "10px 12px",
    borderRadius: 12,
    background: "rgba(255,255,255,0.06)",
    fontWeight: 700,
    letterSpacing: 0.3,
  },
  nav: { display: "flex", flexDirection: "column", gap: 8, marginTop: 6 },
  link: (active) => ({
    textDecoration: "none",
    color: active ? "#0f172a" : "#e2e8f0",
    background: active ? "#e2e8f0" : "rgba(255,255,255,0.06)",
    padding: "10px 12px",
    borderRadius: 10,
    fontWeight: 600,
  }),
  content: { flex: 1, display: "flex", flexDirection: "column" },
  topbar: {
    height: 64,
    background: "#ffffff",
    borderBottom: "1px solid #e5e7eb",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 18px",
  },
  main: { padding: 18 },
  pill: {
    padding: "8px 10px",
    border: "1px solid #e5e7eb",
    borderRadius: 999,
    background: "#fff",
    fontSize: 13,
    color: "#334155",
  },
  btn: {
    padding: "9px 12px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    background: "#0f172a",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
}

export default function DashboardLayout() {
  return (
    <div style={styles.shell}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>Wartel 2.0 Admin</div>

        <div style={{ fontSize: 12, opacity: 0.8, marginTop: 6 }}>MENU</div>
        <nav style={styles.nav}>
          <NavLink to="/dashboard" style={({ isActive }) => styles.link(isActive)}>
            Dashboard
          </NavLink>
          <NavLink to="/users" style={({ isActive }) => styles.link(isActive)}>
            Users
          </NavLink>
          <NavLink to="/roles" style={({ isActive }) => styles.link(isActive)}>
            Roles
          </NavLink>
          <NavLink to="/transactions" style={({ isActive }) => styles.link(isActive)}>
            Transactions
          </NavLink>
          <NavLink to="/settings" style={({ isActive }) => styles.link(isActive)}>
            Settings
          </NavLink>
        </nav>

        <div style={{ marginTop: "auto", fontSize: 12, opacity: 0.75 }}>
          v1.0 • Template cepat & rapi
        </div>
      </aside>

      <section style={styles.content}>
        <header style={styles.topbar}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div style={styles.pill}>Status: Connected</div>
            <div style={styles.pill}>Env: Local</div>
          </div>

          <button
            style={styles.btn}
            onClick={() => {
              localStorage.removeItem("token")
              window.location.href = "/login"
            }}
          >
            Logout
          </button>
        </header>

        <main style={styles.main}>
          <Outlet />
        </main>
      </section>
    </div>
  )
}

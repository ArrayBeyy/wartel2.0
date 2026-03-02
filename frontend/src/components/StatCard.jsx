const styles = {
  card: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 16,
    padding: 14,
    boxShadow: "0 6px 18px rgba(15, 23, 42, 0.06)",
  },
  label: { fontSize: 12, color: "#64748b", fontWeight: 700, letterSpacing: 0.3 },
  value: { marginTop: 8, fontSize: 28, fontWeight: 800, color: "#0f172a" },
  hint: { marginTop: 8, fontSize: 12, color: "#475569" },
}

export default function StatCard({ label, value, hint }) {
  return (
    <div style={styles.card}>
      <div style={styles.label}>{label}</div>
      <div style={styles.value}>{value}</div>
      {hint ? <div style={styles.hint}>{hint}</div> : null}
    </div>
  )
}

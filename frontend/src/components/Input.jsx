export default function Input({ label, type = "text", value, onChange }) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      <label>{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        style={{
          width: "100%",
          padding: "8px",
          marginTop: "4px",
        }}
      />
    </div>
  )
}
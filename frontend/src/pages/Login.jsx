import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
  const data = await login({ email, password });

  // pastikan struktur data sesuai response kamu
  // misalnya data.user.role_id
  if (data?.user?.role_id != null) {
    localStorage.setItem("role_id", String(data.user.role_id));
    localStorage.setItem("user", JSON.stringify(data.user));
  }

  navigate("/dashboard", { replace: true });
    } catch (e) {
      setError(e?.response?.data?.message || "Login gagal")
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <div style={styles.container}>
      {/* Animated Background */}
      <div style={styles.backgroundOverlay}>
        <div style={styles.circle1}></div>
        <div style={styles.circle2}></div>
        <div style={styles.circle3}></div>
      </div>

      {/* Main Content */}
        <div style={styles.contentWrapper} className="login-wrapper">
        {/* Logo and Title Section */}
        <div style={styles.headerSection}>
          <div style={styles.logoWrapper}>
            <img 
              src="/images/zavas-removebg-preview.png" 
              alt="Logo ZAVAS Wartelsuspa" 
              style={styles.logo}
            />
          </div>
          <h1 style={styles.mainTitle}>SISTEM INFORMASI</h1>
          <h2 style={styles.subTitle}>ZAVAS WARTELSUSPA</h2>
          <p style={styles.description}>
            Sistem Wartel Pemasyarakatan
          </p>
        </div>

        {/* Login Card */}
        <div style={styles.loginCard}>
          <div style={styles.cardHeader}>
            <h3 style={styles.welcomeText}>Selamat Datang Kembali</h3>
            <p style={styles.welcomeSubtext}>Silakan masuk untuk melanjutkan</p>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            {error && (
              <div style={styles.errorBox}>
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="10" r="9" stroke="#ef4444" strokeWidth="2"/>
                  <path d="M10 6v4M10 14h.01" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                <span style={styles.errorText}>{error}</span>
              </div>
            )}

            <div style={styles.inputGroup}>
              <label style={styles.label}>Email / Username</label>
              <div style={styles.inputContainer}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={styles.inputIconSvg}>
                  <path d="M16 4H4C2.9 4 2 4.9 2 6v8c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 2l-6 3.75L4 6h12z" fill="#059669"/>
                </svg>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  placeholder="Masukkan email atau username"
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Password</label>
              <div style={styles.inputContainer}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={styles.inputIconSvg}>
                  <path d="M15 8h-1V6c0-2.21-1.79-4-4-4S6 3.79 6 6v2H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2v-8c0-1.1-.9-2-2-2zm-5 7c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm2.5-7h-5V6c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v2z" fill="#059669"/>
                </svg>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.input}
                  placeholder="Masukkan password"
                />
              </div>
            </div>

            <div style={styles.options}>
              <label style={styles.rememberLabel}>
                <input type="checkbox" style={styles.checkbox} />
                <span style={styles.rememberText}>Ingat saya</span>
              </label>
              <a href="#" style={styles.forgotPassword}>Lupa password?</a>
            </div>

            <button 
              type="submit" 
              style={{
                ...styles.loginButton,
                ...(isLoading ? styles.loginButtonDisabled : {})
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg style={styles.loadingSpinner} width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <circle cx="10" cy="10" r="8" stroke="white" strokeWidth="3" strokeLinecap="round" strokeDasharray="50" strokeDashoffset="25"/>
                  </svg>
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 4l6 6-6 6M3 10h13" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </>
              )}
            </button>
          </form>

          <div style={styles.footer}>
            <div style={styles.divider}></div>
            <p style={styles.footerText}>
              Sistem Informasi Pemasyarakatan v2.0
            </p>
            <p style={styles.copyright}>
              © 2026 Detltakode
            </p>
          </div>
        </div>
      </div>

      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-30px) rotate(5deg); }
          }

          @keyframes slideUp {
            from {
              opacity: 0;
              transform: translateY(40px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }

          @keyframes blob1 {
            0%, 100% { 
              transform: translate(0, 0) scale(1);
            }
            33% { 
              transform: translate(30px, -50px) scale(1.1);
            }
            66% { 
              transform: translate(-20px, 20px) scale(0.9);
            }
          }

          @keyframes blob2 {
            0%, 100% { 
              transform: translate(0, 0) scale(1);
            }
            33% { 
              transform: translate(-30px, 30px) scale(0.9);
            }
            66% { 
              transform: translate(20px, -20px) scale(1.1);
            }
          }

          @keyframes blob3 {
            0%, 100% { 
              transform: translate(0, 0) scale(1);
            }
            33% { 
              transform: translate(20px, 40px) scale(1.05);
            }
            66% { 
              transform: translate(-30px, -30px) scale(0.95);
            }
          }

          @media (max-width: 768px) {
            body {
              padding: 1rem;
            }
          }
        `}
      </style>
      <style>
{`
@media (max-width: 1024px) {
  .login-wrapper {
    max-width: 520px;
  }
}

@media (max-width: 768px) {
  .login-wrapper {
    max-width: 100%;
  }
}

@media (max-width: 480px) {
  .login-wrapper {
    padding: 0;
  }
}
`}
</style>

    </div>
  )
}

const styles = {
container: {
  minHeight: "100vh",
  width: "100vw",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "2rem",
  position: "relative",
  overflow: "hidden",
  background:
    "linear-gradient(135deg, #064e3b 0%, #065f46 25%, #047857 50%, #059669 75%, #10b981 100%)",
  fontFamily: "'Poppins', sans-serif",
},
  backgroundOverlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    zIndex: 0,
  },
  circle1: {
    position: "absolute",
    width: "500px",
    height: "500px",
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%)",
    top: "-100px",
    left: "-100px",
    animation: "blob1 20s ease-in-out infinite",
    filter: "blur(60px)",
  },
  circle2: {
    position: "absolute",
    width: "400px",
    height: "400px",
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(5, 150, 105, 0.25) 0%, transparent 70%)",
    bottom: "-80px",
    right: "-80px",
    animation: "blob2 15s ease-in-out infinite",
    filter: "blur(50px)",
  },
  circle3: {
    position: "absolute",
    width: "350px",
    height: "350px",
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(4, 120, 87, 0.2) 0%, transparent 70%)",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    animation: "blob3 18s ease-in-out infinite",
    filter: "blur(70px)",
  },
contentWrapper: {
  position: "relative",
  zIndex: 10,
  width: "100%",
  maxWidth: "520px",     // desktop lebih lebar
  margin: "0 auto",     // PENTING: benar-benar center
  animation: "slideUp 0.8s ease-out",
},
  headerSection: {
    textAlign: "center",
    marginBottom: "2.5rem",
  },
  logoWrapper: {
    display: "inline-block",
    animation: "float 4s ease-in-out infinite",
    marginBottom: "1.5rem",
  },
  logo: {
    width: "180px",
    height: "auto",
    filter: "drop-shadow(0 20px 40px rgba(0, 0, 0, 0.3))",
  },
  mainTitle: {
    fontSize: "2.2rem",
    fontWeight: "800",
    color: "#ffffff",
    marginBottom: "0.5rem",
    textShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
    letterSpacing: "1px",
  },
  subTitle: {
    fontSize: "1.5rem",
    fontWeight: "700",
    color: "#d1fae5",
    marginBottom: "0.75rem",
    textShadow: "0 2px 10px rgba(0, 0, 0, 0.2)",
    letterSpacing: "0.5px",
  },
  description: {
    fontSize: "0.95rem",
    color: "#d1fae5",
    fontWeight: "500",
    opacity: "0.9",
  },
  loginCard: {
    background: "rgba(255, 255, 255, 0.98)",
    borderRadius: "24px",
    padding: "2.5rem",
    boxShadow: "0 25px 50px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(255, 255, 255, 0.3)",
  },
  cardHeader: {
    textAlign: "center",
    marginBottom: "2rem",
  },
  welcomeText: {
    fontSize: "1.75rem",
    fontWeight: "700",
    color: "#065f46",
    marginBottom: "0.5rem",
  },
  welcomeSubtext: {
    fontSize: "0.95rem",
    color: "#6b7280",
    fontWeight: "500",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  errorBox: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    padding: "1rem",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "12px",
    animation: "slideUp 0.3s ease-out",
  },
  errorText: {
    color: "#dc2626",
    fontSize: "0.9rem",
    fontWeight: "500",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  label: {
    fontSize: "0.9rem",
    fontWeight: "600",
    color: "#065f46",
    marginLeft: "0.25rem",
  },
  inputContainer: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  inputIconSvg: {
    position: "absolute",
    left: "1rem",
    pointerEvents: "none",
  },
  input: {
    width: "100%",
    padding: "1rem 1rem 1rem 3rem",
    border: "2px solid #d1fae5",
    borderRadius: "12px",
    fontSize: "0.95rem",
    fontFamily: "'Poppins', sans-serif",
    transition: "all 0.3s ease",
    outline: "none",
    background: "#f0fdf4",
    color: "#065f46",
    fontWeight: "500",
  },
  options: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "-0.25rem",
  },
  rememberLabel: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    cursor: "pointer",
  },
  checkbox: {
    width: "18px",
    height: "18px",
    cursor: "pointer",
    accentColor: "#059669",
  },
  rememberText: {
    fontSize: "0.9rem",
    color: "#374151",
    fontWeight: "500",
  },
  forgotPassword: {
    fontSize: "0.9rem",
    color: "#059669",
    textDecoration: "none",
    fontWeight: "600",
    transition: "all 0.2s ease",
  },
  loginButton: {
    width: "100%",
    padding: "1rem",
    background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
    color: "white",
    border: "none",
    borderRadius: "12px",
    fontSize: "1rem",
    fontWeight: "700",
    cursor: "pointer",
    transition: "all 0.3s ease",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.5rem",
    boxShadow: "0 10px 25px rgba(5, 150, 105, 0.3)",
    fontFamily: "'Poppins', sans-serif",
    marginTop: "0.5rem",
  },
  loginButtonDisabled: {
    opacity: "0.7",
    cursor: "not-allowed",
  },
  loadingSpinner: {
    animation: "spin 1s linear infinite",
  },
  footer: {
    marginTop: "2rem",
    textAlign: "center",
  },
  divider: {
    height: "1px",
    background: "linear-gradient(90deg, transparent, #d1fae5, transparent)",
    marginBottom: "1rem",
  },
  footerText: {
    fontSize: "0.85rem",
    color: "#6b7280",
    fontWeight: "600",
    marginBottom: "0.25rem",
  },
  copyright: {
    fontSize: "0.8rem",
    color: "#9ca3af",
    fontWeight: "500",
  },
}

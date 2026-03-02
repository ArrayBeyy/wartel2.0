import { createContext, useContext, useEffect, useMemo, useState } from "react"
import api from "../api/axios"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token") || "")
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("user")
    return raw ? JSON.parse(raw) : null
  })
  const [loading, setLoading] = useState(true)

useEffect(() => {
  const init = async () => {
    try {
      if (!token) {
        setLoading(false)
        return
      }

      const res = await api.get("/auth/me")
      setUser(res.data)
      localStorage.setItem("user", JSON.stringify(res.data))
    } catch (e) {
      const status = e?.response?.status
      // hanya logout kalau benar-benar unauthorized
      if (status === 401 || status === 403) {
        setToken("")
        setUser(null)
        localStorage.removeItem("token")
        localStorage.removeItem("user")
      }
    } finally {
      setLoading(false)
    }
  }

  init()
}, [token])


  const login = async ({ email, password }) => {
    const res = await api.post("/auth/login", { email, password })
    const newToken = res.data.token
    const newUser = res.data.user

    setToken(newToken)
    setUser(newUser)

    localStorage.setItem("token", newToken)
    localStorage.setItem("user", JSON.stringify(newUser))
    return res.data
  }

  const logout = () => {
    setToken("")
    setUser(null)
    localStorage.removeItem("token")
    localStorage.removeItem("user")
  }

  const value = useMemo(() => ({ token, user, loading, login, logout }), [token, user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

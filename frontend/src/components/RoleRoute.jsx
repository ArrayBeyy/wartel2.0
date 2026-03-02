import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function RoleRoute({ allowRoleIds = [] }) {
  const { user } = useAuth()

  if (!user) return <Navigate to="/login" replace />

  const ok = allowRoleIds.includes(Number(user.role_id))
  if (!ok) {
    // ❗ jangan redirect ke /dashboard karena bisa loop
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

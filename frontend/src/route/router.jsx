import { createBrowserRouter } from "react-router-dom"

import ProtectedRoute from "../components/ProtectedRoute"
import RoleRoute from "../components/RoleRoute"

import Dashboard from "../layouts/Dashboard"
import Roles from "../pages/Roles"

// (opsional) halaman lain
// import Login from "../pages/Login"
// import NotFound from "../pages/NotFound"

export const router = createBrowserRouter([
  // contoh login
  // { path: "/login", element: <Login /> },

  {
    path: "/dashboard",
    element: <ProtectedRoute />,
    children: [
      {
        element: <Dashboard />,
        children: [
          // default dashboard page (opsional)
          // { index: true, element: <DashboardHome /> },

          // khusus super admin
          {
            element: <RoleRoute allowRoleIds={[1]} />,
            children: [
              { path: "roles", element: <Roles /> },
              // { path: "branches", element: <Branches /> },
              // { path: "users", element: <Users /> },
            ],
          },

          // contoh: semua user login bisa
          // { path: "vouchers", element: <Vouchers /> },
        ],
      },
    ],
  },

  // fallback 404 (opsional)
  // { path: "*", element: <NotFound /> },
])

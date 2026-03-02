import { Routes, Route, Navigate } from "react-router-dom"

import ProtectedRoute from "./components/ProtectedRoute"
import RoleRoute from "./components/RoleRoute"

import DashboardLayout from "./pages/Dashboard"
import DashboardIndex from "./pages/DashboardIndex"

import Roles from "./pages/Roles"
import Branches from "./pages/Branches"
import Users from "./pages/Users"
import Login from "./pages/Login"
import Pricings from "./pages/Pricing"
import Packages from "./pages/Packages"
import Vouchers from "./pages/Vouchers"
import NamePhoneOwners from "./pages/NamePhoneOwners"
import TopUps from "./pages/TopUps";
import Reports from "./pages/Reports";
import PhoneNumbers from "./pages/PhoneNumbers";



export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardIndex />} />

          {/* ✅ route yang SEMUA user login boleh akses */}
          <Route path="pricings" element={<Pricings />} />
          <Route path="packages" element={<Packages />} /> {/* ✅ tambah ini */}
          <Route path="name-phone-owners" element={<NamePhoneOwners />} />
          <Route path="vouchers" element={<Vouchers />} />
          <Route path="top-ups" element={<TopUps />} />
          <Route path="reports" element={<Reports />} />
          <Route path="phone-numbers" element={<PhoneNumbers />} />
          

          {/* ✅ Super Admin only */}
          <Route element={<RoleRoute allowRoleIds={[1]} />}>
            <Route path="roles" element={<Roles />} />
            <Route path="branches" element={<Branches />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

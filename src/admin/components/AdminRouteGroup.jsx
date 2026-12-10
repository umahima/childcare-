import { Outlet } from 'react-router-dom'
import AdminAuthProvider from '../auth/AdminAuthProvider.jsx'

export default function AdminRouteGroup() {
  return <AdminAuthProvider><Outlet /></AdminAuthProvider>
}

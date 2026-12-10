import { useState } from 'react'
import { ArrowUpRight, Info } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { useAdminAuth } from '../auth/useAdminAuth.js'
import { useAdminData } from '../data/useAdminData.js'
import AdminSidebar from './AdminSidebar.jsx'
import AdminTopbar from './AdminTopbar.jsx'
import AdminLoadState from './AdminLoadState.jsx'
import '../admin.css'

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { admin, logout } = useAdminAuth()
  const { data, loading, refreshing, error, reload } = useAdminData()
  return (
    <div className="admin-shell">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} data={data} onLogout={logout} />
      <div className="admin-main">
        <AdminTopbar admin={admin} refreshing={refreshing} onRefresh={() => reload().catch(() => {})} onMenuClick={() => setSidebarOpen(true)} />
        <div className="admin-demo-banner"><Info size={15} /><p><b>Live admin workspace</b><span> User, provider, center, booking, review, and CCTV records are managed from MongoDB. Policy and complaint modules remain separate.</span></p><Link to="/">Back to site <ArrowUpRight size={13} /></Link></div>
        <main className="admin-content">
          <AdminLoadState loading={loading} error={error} onRetry={() => reload().catch(() => {})} />
          {!loading && data && <Outlet />}
        </main>
        <footer className="admin-footer"><span>Little Steps Admin Console</span><span>Live records · Server-authorized operations</span><span>Admin API · Protected</span></footer>
      </div>
    </div>
  )
}

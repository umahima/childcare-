import { useState } from 'react'
import { ArrowUpRight, Info } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import ProviderSidebar from './components/ProviderSidebar.jsx'
import ProviderTopbar from './components/ProviderTopbar.jsx'
import { useProvider } from './useProvider.js'
import './provider.css'

export default function ProviderLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { provider } = useProvider()

  return (
    <div className="provider-shell">
      <ProviderSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} provider={provider} />
      <div className="provider-main">
        <ProviderTopbar onMenuClick={() => setSidebarOpen(true)} />
        <div className="provider-demo-banner"><Info size={15} /><p><b>Live provider workspace</b><span> Centre data, documents, caregivers, CCTV details, and booking responses are saved to your account.</span></p><Link to="/">Back to site <ArrowUpRight size={13} /></Link></div>
        <main className="provider-content"><Outlet /></main>
        <footer className="provider-footer"><span>Little Steps Provider Studio</span><span>Live account · Booking operations connected</span><Link to="/contact">Help & support <ArrowUpRight size={12} /></Link></footer>
      </div>
    </div>
  )
}

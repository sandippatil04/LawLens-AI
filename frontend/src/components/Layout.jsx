import { useState } from 'react'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import LawLensVoiceAssistant from './LawLensVoiceAssistant'

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
      <LawLensVoiceAssistant />
    </div>
  )
}

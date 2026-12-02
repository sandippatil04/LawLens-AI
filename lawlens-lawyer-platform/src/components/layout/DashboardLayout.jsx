import React, { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import LawyerSidebar from './LawyerSidebar'
import LawyerTopbar from './LawyerTopbar'

const titles = {
  '/dashboard': 'Dashboard',
  '/dashboard/requests': 'Consultation Requests',
  '/dashboard/bookings': 'Bookings',
  '/dashboard/availability': 'Availability',
  '/dashboard/messages': 'Messages',
  '/dashboard/earnings': 'Earnings',
  '/dashboard/reviews': 'Reviews',
  '/dashboard/documents': 'Documents',
  '/dashboard/profile': 'My Profile',
  '/dashboard/settings': 'Settings',
  '/dashboard/notifications': 'Notifications',
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const title = titles[location.pathname] || 'Dashboard'

  return (
    <div className="min-h-screen bg-navy-950 bg-grid flex">
      <LawyerSidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <LawyerTopbar title={title} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { useAuth } from './context/AuthContext'

import LawyerLogin from './pages/auth/LawyerLogin'
import LawyerRegister from './pages/auth/LawyerRegister'

import DashboardLayout from './components/layout/DashboardLayout'
import ProtectedRoute from './components/layout/ProtectedRoute'
import Dashboard from './pages/dashboard/Dashboard'
import Requests from './pages/dashboard/Requests'
import Bookings from './pages/dashboard/Bookings'
import Availability from './pages/dashboard/Availability'
import Messages from './pages/dashboard/Messages'
import CallScreen from './pages/dashboard/CallScreen'
import Earnings from './pages/dashboard/Earnings'
import Reviews from './pages/dashboard/Reviews'
import Documents from './pages/dashboard/Documents'
import Notifications from './pages/dashboard/Notifications'
import Profile from './pages/dashboard/Profile'
import Settings from './pages/dashboard/Settings'

function GuestRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-full border-2 border-skyline-400 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-slate-400 mt-4">Checking your lawyer account…</p>
        </div>
      </div>
    )
  }

  // Once a lawyer has logged in, /, /login and /register all lead to
  // their dashboard until they explicitly log out.
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return children
}

function EntryRoute() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-full border-2 border-skyline-400 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-slate-400 mt-4">Checking your lawyer account…</p>
        </div>
      </div>
    )
  }

  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />
}

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<EntryRoute />} />
        <Route path="/login" element={<GuestRoute><LawyerLogin /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><LawyerRegister /></GuestRoute>} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="requests" element={<Requests />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="availability" element={<Availability />} />
          <Route path="messages" element={<Messages />} />
          <Route path="earnings" element={<Earnings />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="documents" element={<Documents />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route
          path="/dashboard/call/:id"
          element={
            <ProtectedRoute>
              <CallScreen />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<EntryRoute />} />
      </Routes>
    </ThemeProvider>
  )
}

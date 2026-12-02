import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import AdminLayout from './components/layout/AdminLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import UsersPage from './pages/Users.jsx'
import Complaints from './pages/Complaints.jsx'
import Feedback from './pages/Feedback.jsx'
import Lawyers from './pages/Lawyers.jsx'
import LegalActivity from './pages/LegalActivity.jsx'
import Reports from './pages/Reports.jsx'
import Notifications from './pages/Notifications.jsx'
import Settings from './pages/Settings.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="complaints" element={<Complaints />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="lawyers" element={<Lawyers />} />
        <Route path="legal-activity" element={<LegalActivity />} />
        <Route path="reports" element={<Reports />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

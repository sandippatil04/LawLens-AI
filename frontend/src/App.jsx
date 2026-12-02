import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import ChatPage from './pages/ChatPage'
import DocumentAnalysisPage from './pages/DocumentAnalysisPage'
import GenerateDocumentPage from './pages/GenerateDocumentPage'
import ContractComparisonPage from './pages/ContractComparisonPage'
import LawyerFinderPage from './pages/LawyerFinderPage'
import FinderPage from './pages/FinderPage'
import ProfilePage from './pages/ProfilePage'
import ConsultationsPage from './pages/ConsultationsPage'
import SettingsPage from './pages/SettingsPage'
import HistoryPage from './pages/HistoryPage'
import LoginPage from './pages/LoginPage'
import SupportPage from './pages/SupportPage'
import AboutPage from './pages/AboutPage'
import LawyerChatPage from './pages/LawyerChatPage'
import VoiceAgentPage from './pages/VoiceAgentPage'

function ProtectedLayout() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<ChatPage />} />
        <Route path="/voice-agent" element={<VoiceAgentPage />} />
        <Route path="/document-analysis" element={<DocumentAnalysisPage />} />
        <Route path="/generate-document" element={<GenerateDocumentPage />} />
        <Route path="/contract-comparison" element={<ContractComparisonPage />} />
        <Route path="/lawyer-finder" element={<LawyerFinderPage />} />
        <Route path="/lawyer-chat/:lawyerId" element={<LawyerChatPage />} />
        <Route path="/finder" element={<FinderPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/consultations" element={<ConsultationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}

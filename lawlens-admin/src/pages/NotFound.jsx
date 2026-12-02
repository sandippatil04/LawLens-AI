import { Link } from 'react-router-dom'
import LawLensLogo from '../components/common/LawLensLogo.jsx'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-navy-gradient flex flex-col items-center justify-center p-4 text-center">
      <div className="mb-5"><LawLensLogo /></div>
      <h1 className="text-text text-3xl font-bold font-display">404</h1>
      <p className="text-muted text-sm mt-2 mb-6">This admin page doesn't exist or has been moved.</p>
      <Link
        to="/"
        className="rounded-lg bg-accent-gradient text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:opacity-95 transition-opacity"
      >
        Back to dashboard
      </Link>
    </div>
  )
}

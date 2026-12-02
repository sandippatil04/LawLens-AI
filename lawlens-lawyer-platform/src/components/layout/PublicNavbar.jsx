import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../common/Button'
import { useAuth } from '../../context/AuthContext'
import ThemeToggle from '../common/ThemeToggle'
import LawLensLogo from '../common/LawLensLogo'

export default function PublicNavbar() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="group">
          <LawLensLogo compact />
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm text-muted">
          <Link to="/" className="hover:text-text transition-colors">Find a Lawyer</Link>
          <a href="#how-it-works" className="hover:text-text transition-colors">How it works</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
          >
            {isAuthenticated ? 'Dashboard' : 'Lawyer Login'}
          </Button>
          <Button size="sm" onClick={() => navigate('/register')}>
            Join as a Lawyer
          </Button>
        </div>
      </div>
    </header>
  )
}

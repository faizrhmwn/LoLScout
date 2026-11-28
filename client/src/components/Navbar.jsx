import React, { useState, useEffect } from 'react'
import { Shield, LogIn, LogOut, User, WifiOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'
import { useAuth } from '../context/AuthContext'
import AuthModal from './AuthModal'

export default function Navbar() {
  const { user, logout } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const handleLogout = async () => {
    try { await logout() } catch (e) { console.error(e) }
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-paper border-b-2 border-rule-2">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group rounded-card">
            <div className="w-8 h-8 rounded-card bg-ink text-paper flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display font-extrabold text-xl tracking-tight text-ink uppercase leading-none">
                LoLScout
              </span>
              <span className="font-outlier text-xs font-medium text-muted">
                2026
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-5 text-sm font-medium text-muted">
              <Link to="/matches" className="hover:text-ink underline-offset-4 hover:underline">Schedule</Link>
              <Link to="/teams" className="hover:text-ink underline-offset-4 hover:underline">Teams</Link>
              <Link to="/favorites" className="hover:text-ink underline-offset-4 hover:underline">Watchlist</Link>
            </nav>

            {/* Global Network Status Indicator */}
            {isOnline ? (
              <span
                role="status"
                className="text-xs font-medium text-muted border border-rule bg-paper-2 px-2.5 py-1 rounded-card cursor-default"
                title="Status jaringan: Online"
              >
                Online
              </span>
            ) : (
              <span
                role="status"
                className="flex items-center gap-1.5 text-xs font-semibold text-accent-ink bg-accent px-2.5 py-1 rounded-card cursor-default"
                title="Status jaringan: Mode Luring (data dari penyimpanan lokal)"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline</span>
              </span>
            )}

            <ThemeToggle />

            {/* Auth button */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 text-xs font-medium text-ink bg-paper-2 border border-rule hover:bg-paper-3 px-2.5 py-1.5 rounded-card"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.email?.split('@')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="flex items-center gap-1 text-xs font-medium text-muted hover:text-error border border-rule hover:border-error px-2 py-1.5 rounded-card cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowModal(true)}
                className="sport-btn-volt flex items-center gap-1.5 text-sm px-3.5 py-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {showModal && <AuthModal onClose={() => setShowModal(false)} />}
    </>
  )
}

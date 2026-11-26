import React, { useState, useEffect } from 'react'
import { Shield, LogIn, LogOut, User, Wifi, WifiOff } from 'lucide-react'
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
      <header className="sticky top-0 z-40 bg-[#0b0f17]/95 backdrop-blur-md border-b border-[#1e293b] transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-[#1e293b] flex items-center justify-center text-cyan-400 group-hover:bg-cyan-500/10 transition">
              <Shield className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-bold text-sm tracking-tight text-white">
                  LoL<span className="text-cyan-400">Scout</span>
                </span>
                <span className="text-[10px] font-medium text-slate-400 bg-slate-800/80 px-1.5 py-0.5 rounded">
                  2026
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Competitive Esports Hub</p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <div className="hidden sm:flex items-center gap-5 text-xs text-slate-400">
              <Link to="/matches" className="hover:text-white transition">Schedule</Link>
              <Link to="/teams" className="hover:text-white transition">Teams</Link>
              <Link to="/favorites" className="hover:text-white transition">Watchlist</Link>
            </div>

            {/* Global Network Status Indicator Badge */}
            {isOnline ? (
              <span
                className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-full cursor-default"
                title="Status Jaringan: Online & Terhubung ke Server"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="hidden xs:inline sm:inline">Online</span>
              </span>
            ) : (
              <span
                className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-full animate-pulse cursor-default"
                title="Status Jaringan: Mode Luring (Data dari Penyimpanan Lokal)"
              >
                <WifiOff className="w-3 h-3 text-amber-400" />
                <span>Offline</span>
              </span>
            )}

            <ThemeToggle />

            {/* Auth button */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link to="/profile" className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition">
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline max-w-[100px] truncate">{user.email?.split('@')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-400 transition px-2 py-1 rounded-lg hover:bg-red-500/10"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-900 bg-amber-400 hover:bg-amber-300 transition px-3 py-1.5 rounded-lg"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {showModal && <AuthModal onClose={() => setShowModal(false)} />}
    </>
  )
}

import React, { useState, useEffect } from 'react'
import {
  Download,
  Database,
  Server,
  Smartphone,
  Cpu,
  Sun,
  Moon,
  Palette,
  LogIn,
  LogOut,
  RefreshCw,
  CheckCircle2,
  HardDrive,
  Trash2,
  Swords,
  WifiOff
} from 'lucide-react'
import PwaInstallModal from '../components/PwaInstallModal'
import AuthModal from '../components/AuthModal'
import TeamComparisonModal from '../components/TeamComparisonModal'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import { offlineStorage } from '../services/offlineStorage'

export default function ProfilePage() {
  const { theme, setTheme } = useTheme()
  const { user, logout } = useAuth()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [showModal, setShowModal] = useState(false)

  const [syncLoading, setSyncLoading] = useState(false)
  const [syncProgress, setSyncProgress] = useState(null)
  const [syncResult, setSyncResult] = useState(null)
  const [storageStats, setStorageStats] = useState({
    matchCount: 0,
    teamCount: 0,
    matchDetailCount: 0,
    teamDetailCount: 0,
    hasLastAnalysis: false,
    lastAnalysisDate: null,
    lastComparisonTeams: null
  })
  const [showCompareModal, setShowCompareModal] = useState(false)
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )

  const refreshStats = () => {
    setStorageStats(offlineStorage.getStats())
  }

  useEffect(() => {
    refreshStats()

    const handleBeforeInstall = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setIsInstalled(true)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  function handleInstallClick() {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      deferredPrompt.userChoice.then((choice) => {
        if (choice.outcome === 'accepted') {
          setIsInstalled(true)
        }
        setDeferredPrompt(null)
      })
    } else {
      setShowModal(true)
    }
  }

  async function handleSyncFavorites() {
    if (!user) {
      setShowAuthModal(true)
      return
    }

    setSyncLoading(true)
    setSyncResult(null)
    setSyncProgress('Memulai proses unduhan jadwal tim favorit...')

    try {
      const res = await api.syncFavoritesOffline(user.id, (prog) => {
        setSyncProgress(prog.message)
      })

      setSyncResult({
        success: true,
        message: res.message || 'Semua jadwal dan detail tim favorit berhasil disimpan ke penyimpanan lokal.'
      })
      refreshStats()
    } catch (err) {
      console.error('Sync favorites error:', err)
      setSyncResult({
        success: false,
        message: err.message || 'Gagal mengunduh jadwal favorit. Pastikan koneksi aktif.'
      })
    } finally {
      setSyncLoading(false)
      setSyncProgress(null)
    }
  }

  function handleClearCache() {
    if (confirm('Bersihkan seluruh cache pertandingan dan tim offline dari peramban lokal?')) {
      offlineStorage.clearAll()
      refreshStats()
      setSyncResult({
        success: true,
        message: 'Cache lokal berhasil dibersihkan.'
      })
      setTimeout(() => setSyncResult(null), 3000)
    }
  }

  return (
    <div className="pb-28 pt-6 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-6">
      {/* Top Banner Header */}
      <section className="sport-bar-top sport-hair-bottom pt-5 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-ink uppercase">
            Developer Profile PPB 2026
          </h1>
          <p className="text-sm text-muted mt-1">
            Final project developer information and PWA offline storage controller.
          </p>
        </div>
        <div>
          {isOnline ? (
            <span
              role="status"
              className="text-xs font-semibold px-3 py-1 rounded-card bg-paper-2 text-ink border border-rule inline-flex items-center gap-1.5"
            >
              Jaringan Online
            </span>
          ) : (
            <span
              role="status"
              className="text-xs font-semibold px-3 py-1 rounded-card bg-accent text-accent-ink inline-flex items-center gap-1.5"
            >
              <WifiOff className="w-3.5 h-3.5" />
              Mode Luring (Offline)
            </span>
          )}
        </div>
      </section>

      {/* Account Card */}
      <section className="p-5 sport-well">
        <h2 className="text-base font-display font-bold text-ink uppercase mb-3">Account</h2>
        {user ? (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-card bg-accent text-accent-ink flex items-center justify-center font-display font-extrabold text-lg shrink-0">
                {user.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{user.email}</p>
                <p className="text-xs text-muted mt-0.5">Signed in, Personal Watchlist Active</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="sport-btn-outline flex items-center gap-1.5 text-xs px-3 py-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">Browsing as Guest</p>
              <p className="text-xs text-muted mt-0.5">Sign in to access your personal watchlist and offline sync</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="sport-btn-volt flex items-center gap-1.5 text-sm px-4 py-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" /> Sign In
            </button>
          </div>
        )}
      </section>

      {/* PANEL KONTROL PENYIMPANAN LOKAL & UNDUH JADWAL FAVORIT */}
      <section className="p-5 bg-paper border-2 border-rule-2 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sport-hair-bottom pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-card bg-ink text-paper flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-ink uppercase">
                Panel Kontrol Penyimpanan Lokal & Sinkronisasi Offline
              </h2>
              <p className="text-xs text-muted">
                Kelola cache jadwal, draft pick/ban, dan tinjau analisis pertandingan secara luring.
              </p>
            </div>
          </div>
        </div>

        {/* Action Button: Unduh Jadwal Tim Favorit */}
        <div className="bg-paper-2 border border-rule p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-display font-bold text-ink uppercase flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              Unduh Jadwal & Draft Tim Favorit ke Lokal
            </h3>
            <p className="text-xs text-muted leading-relaxed max-w-xl">
              Mengunduh semua jadwal pertandingan, riwayat draft pick/ban, dan 5-role roster untuk seluruh tim di Watchlist kamu agar tetap utuh saat offline.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncFavorites}
            disabled={syncLoading}
            className="sport-btn-volt px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${syncLoading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            <span>{syncLoading ? 'Mengunduh...' : 'Unduh Jadwal Favorit'}</span>
          </button>
        </div>

        {syncProgress && (
          <div role="status" className="p-3 rounded-card bg-paper-2 border border-rule text-xs text-ink flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none shrink-0" />
            <span>{syncProgress}</span>
          </div>
        )}

        {syncResult && (
          <div
            role="status"
            className={`p-3 rounded-card text-xs flex items-center gap-2 border ${
              syncResult.success
                ? 'bg-paper-2 border-success text-ink'
                : 'bg-paper-2 border-error text-error'
            }`}
          >
            {syncResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            ) : (
              <Trash2 className="w-4 h-4 text-error shrink-0" />
            )}
            <span>{syncResult.message}</span>
          </div>
        )}

        {/* Cache Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule text-xs">
          <div className="p-3.5 bg-paper-2">
            <span className="text-xs text-muted font-medium block">Pertandingan Tercache</span>
            <span className="sport-figure text-2xl text-ink mt-1 block">
              {storageStats.matchCount} Matches
            </span>
            <span className="sport-mono text-xs text-muted">
              {storageStats.matchDetailCount} detail draft
            </span>
          </div>

          <div className="p-3.5 bg-paper-2">
            <span className="text-xs text-muted font-medium block">Tim & Roster Tercache</span>
            <span className="sport-figure text-2xl text-ink mt-1 block">
              {storageStats.teamCount} Tim
            </span>
            <span className="sport-mono text-xs text-muted">
              {storageStats.teamDetailCount} profil lengkap
            </span>
          </div>

          <div className="p-3.5 bg-paper-2">
            <span className="text-xs text-muted font-medium block">Analisis Terakhir</span>
            <span className="text-sm font-semibold text-ink mt-1 block truncate">
              {storageStats.lastComparisonTeams || 'Belum Ada'}
            </span>
            <span className="text-xs text-muted">
              {storageStats.hasLastAnalysis ? 'Tersimpan Offline' : 'Buka H2H untuk analisa'}
            </span>
          </div>

          <div className="p-3.5 bg-paper-2 flex flex-col justify-between">
            <span className="text-xs text-muted font-medium block">Status Storage</span>
            <span className="text-xs font-semibold text-success mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Siap Luring
            </span>
            <button
              type="button"
              onClick={handleClearCache}
              className="text-xs text-error hover:underline mt-1 text-left flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Bersihkan Cache
            </button>
          </div>
        </div>

        {/* Quick Launch Button for Offline Analysis */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 sport-hair-top">
          <span className="text-xs text-muted">
            Tinjau ulang analisis perbandingan dua tim secara luring:
          </span>
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="sport-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5" />
            <span>Buka Analisis H2H</span>
          </button>
        </div>
      </section>

      {/* Developer Card */}
      <section className="p-5 sport-well flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-card bg-ink text-paper flex items-center justify-center font-display font-extrabold text-xl shrink-0">
            FAR
          </div>
          <div>
            <h2 className="text-xl font-display font-bold text-ink uppercase">Faiz Alif Rahmawan</h2>
            <div className="sport-mono text-xs font-semibold text-ink mt-0.5">
              NIM: 21120124130063
            </div>
            <p className="text-xs text-muted mt-0.5">
              Computer Engineering, Diponegoro University
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleInstallClick}
          className="sport-btn-volt px-4 py-2 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isInstalled ? 'App Installed' : 'Install PWA'}</span>
        </button>
      </section>

      {/* Display Theme */}
      <section className="p-5 bg-paper border border-rule space-y-3">
        <div className="flex items-center gap-2 sport-hair-bottom pb-3">
          <Palette className="w-4 h-4 text-ink" />
          <h2 className="text-lg font-display font-bold text-ink uppercase">Display Theme</h2>
        </div>
        <p className="text-xs text-muted">Choose your interface theme preference.</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-2 px-4 py-2 rounded-card text-xs font-semibold border cursor-pointer ${
              theme === 'dark'
                ? 'bg-accent text-accent-ink border-accent'
                : 'bg-paper-2 border-rule text-muted hover:text-ink'
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark Mode
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-2 px-4 py-2 rounded-card text-xs font-semibold border cursor-pointer ${
              theme === 'light'
                ? 'bg-accent text-accent-ink border-accent'
                : 'bg-paper-2 border-rule text-muted hover:text-ink'
            }`}
          >
            <Sun className="w-4 h-4" />
            Light Mode
          </button>
        </div>
      </section>

      {/* System Architecture */}
      <section className="p-5 bg-paper border border-rule space-y-4">
        <div className="flex items-center justify-between sport-hair-bottom pb-3">
          <h2 className="text-lg font-display font-bold text-ink uppercase flex items-center gap-2">
            <Cpu className="w-4 h-4" />
            System Architecture Specifications
          </h2>
          <span className="text-xs text-muted">PWA & Web Service</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-card bg-paper-2 border border-rule space-y-1">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <Smartphone className="w-4 h-4" />
              <span>Frontend Platform</span>
            </div>
            <p className="text-muted text-xs leading-relaxed">
              React 19, Vite, Tailwind CSS, PWA Service Worker (Offline Support).
            </p>
          </div>

          <div className="p-3.5 rounded-card bg-paper-2 border border-rule space-y-1">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <Server className="w-4 h-4" />
              <span>Backend Web Service</span>
            </div>
            <p className="text-muted text-xs leading-relaxed">
              Node.js and Express REST API serving custom esports data endpoints.
            </p>
          </div>

          <div className="p-3.5 rounded-card bg-paper-2 border border-rule space-y-1">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <Database className="w-4 h-4" />
              <span>Database Engine</span>
            </div>
            <p className="text-muted text-xs leading-relaxed">
              Supabase PostgreSQL (861+ real pro matches, 53 official teams).
            </p>
          </div>
        </div>
      </section>

      <PwaInstallModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onInstall={handleInstallClick}
        hasPrompt={Boolean(deferredPrompt)}
      />
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
      {showCompareModal && (
        <TeamComparisonModal
          isOpen={showCompareModal}
          onClose={() => {
            setShowCompareModal(false)
            refreshStats()
          }}
        />
      )}
    </div>
  )
}

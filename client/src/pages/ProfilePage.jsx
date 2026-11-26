import React, { useState, useEffect } from 'react'
import {
  Download,
  Database,
  Server,
  Smartphone,
  User,
  Cpu,
  Sun,
  Moon,
  Palette,
  LogIn,
  LogOut,
  Mail,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  HardDrive,
  Trash2,
  Swords,
  Wifi,
  WifiOff,
  Sparkles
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

  // Offline Control Panel State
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

  // Handle Download / Sync Favorite Teams Schedule for Offline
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
        message: res.message || 'Semua jadwal & detail tim favorit berhasil disimpan ke penyimpanan lokal!'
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

  // Handle Clear Offline Storage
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
    <div className="pb-28 pt-4 px-4 sm:px-6 max-w-6xl mx-auto space-y-5">
      {/* Top Banner Header */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Student & System Identity
          </span>
          <h1 className="text-xl font-bold text-white mt-1">
            Developer Profile PPB 2026
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Final project developer information and PWA offline storage controller
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isOnline ? (
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 w-fit">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Jaringan Online
            </span>
          ) : (
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 w-fit">
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              Mode Luring (Offline)
            </span>
          )}
        </div>
      </div>

      {/* Account Card */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-[#1e293b] shadow-sm">
        <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-3">Account</p>
        {user ? (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center font-bold text-amber-400 text-sm shrink-0">
                {user.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{user.email}</p>
                <p className="text-xs text-slate-400 mt-0.5">Signed in · Personal Watchlist Active</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-3 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-sm font-semibold text-white">Browsing as Guest</p>
              <p className="text-xs text-slate-400 mt-0.5">Sign in to unlock your personal watchlist and offline sync</p>
            </div>
            <button
              onClick={() => setShowAuthModal(true)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 bg-amber-400 hover:bg-amber-300 px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </button>
          </div>
        )}
      </div>

      {/* PANEL KONTROL PENYIMPANAN LOKAL & UNDUH JADWAL FAVORIT */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-blue-500/30 space-y-4 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1e293b] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                Panel Kontrol Penyimpanan Lokal & Sinkronisasi Offline
              </h3>
              <p className="text-xs text-slate-400">
                Kelola cache jadwal, draft pick/ban, dan tinjau analisis pertandingan secara luring.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full border border-blue-500/20 w-fit">
            Responsi PPB 2026 Feature
          </span>
        </div>

        {/* Action Button: Unduh Jadwal Tim Favorit */}
        <div className="bg-[#0b0f17] border border-[#1e293b] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Download className="w-4 h-4 text-emerald-400" />
              Unduh Jadwal & Draft Tim Favorit ke Lokal
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed max-w-xl">
              Mengunduh semua jadwal pertandingan, riwayat draft pick/ban, dan 5-role roster untuk seluruh tim di Watchlist kamu agar peramban tetap utuh saat offline tanpa internet.
            </p>
          </div>
          <button
            onClick={handleSyncFavorites}
            disabled={syncLoading}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-sm shrink-0 ${
              syncLoading
                ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncLoading ? 'animate-spin' : ''}`} />
            <span>{syncLoading ? 'Mengunduh...' : 'Unduh Jadwal Favorit'}</span>
          </button>
        </div>

        {/* Progress & Result Banner */}
        {syncProgress && (
          <div className="p-3 rounded-xl bg-blue-950/60 border border-blue-800/60 text-xs text-blue-300 flex items-center gap-2 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />
            <span>{syncProgress}</span>
          </div>
        )}

        {syncResult && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              syncResult.success
                ? 'bg-emerald-950/60 border border-emerald-800/60 text-emerald-300'
                : 'bg-red-950/60 border border-red-800/60 text-red-300'
            }`}
          >
            {syncResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{syncResult.message}</span>
          </div>
        )}

        {/* Cache Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[#0b0f17] border border-[#1e293b]">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Pertandingan Tercache</span>
            <span className="text-base font-bold text-white mt-0.5 block">
              {storageStats.matchCount} Matches
            </span>
            <span className="text-[10px] text-slate-500">
              {storageStats.matchDetailCount} detail draft
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#0b0f17] border border-[#1e293b]">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Tim & Roster Tercache</span>
            <span className="text-base font-bold text-white mt-0.5 block">
              {storageStats.teamCount} Tim
            </span>
            <span className="text-[10px] text-slate-500">
              {storageStats.teamDetailCount} profil lengkap
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#0b0f17] border border-[#1e293b]">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Analisis Terakhir</span>
            <span className="text-xs font-bold text-amber-400 mt-1 block truncate">
              {storageStats.lastComparisonTeams || 'Belum Ada'}
            </span>
            <span className="text-[10px] text-slate-500">
              {storageStats.hasLastAnalysis ? 'Tersimpan Offline' : 'Buka H2H untuk analisa'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#0b0f17] border border-[#1e293b] flex flex-col justify-between">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Status Storage</span>
            <span className="text-xs font-bold text-emerald-400 mt-1 block flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Siap Luring
            </span>
            <button
              onClick={handleClearCache}
              className="text-[10px] text-red-400 hover:text-red-300 hover:underline mt-1 text-left flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-2.5 h-2.5" /> Bersihkan Cache
            </button>
          </div>
        </div>

        {/* Quick Launch Buttons for Offline Analysis */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e293b]">
          <span className="text-xs text-slate-400">
            Tinjau ulang analisis perbandingan dua tim secara luring:
          </span>
          <button
            onClick={() => setShowCompareModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-bold text-xs transition cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5" />
            <span>Buka Layar Perbandingan & Analisis (H2H)</span>
          </button>
        </div>
      </div>

      {/* Developer Card */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-[#1e293b] shadow-sm flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center font-bold text-lg text-blue-400 shrink-0">
            FAR
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Faiz Alif Rahmawan</h2>
            <div className="text-xs font-semibold text-blue-400 mt-0.5">
              NIM: 21120124130063
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Computer Engineering &bull; Diponegoro University
            </p>
          </div>
        </div>

        <button
          onClick={handleInstallClick}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center gap-2 transition cursor-pointer shadow-sm"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isInstalled ? 'App Installed' : 'Install PWA'}</span>
        </button>
      </div>

      {/* Tema Tampilan */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-[#1e293b] space-y-3 shadow-sm">
        <div className="flex items-center gap-2 border-b border-[#1e293b] pb-3">
          <Palette className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">Display Theme</h3>
        </div>
        <p className="text-xs text-slate-400">Choose your interface theme preference.</p>
        <div className="flex gap-3">
          <button
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
              theme === 'dark'
                ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-400'
                : 'bg-[#0b0f17] border-[#1e293b] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark Mode
          </button>
          <button
            onClick={() => setTheme('light')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
              theme === 'light'
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                : 'bg-[#0b0f17] border-[#1e293b] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="w-4 h-4" />
            Light Mode
          </button>
        </div>
      </div>

      {/* System Architecture */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-[#1e293b] space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#1e293b] pb-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-400" />
            System Architecture Specifications
          </h3>
          <span className="text-[11px] text-slate-400">PWA &bull; Web Service</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-[#1e293b] space-y-1">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Smartphone className="w-4 h-4 text-blue-400" />
              <span>Frontend Platform</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              React 19 + Vite + Tailwind CSS + PWA Service Worker (Offline Support).
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-[#1e293b] space-y-1">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Server className="w-4 h-4 text-emerald-400" />
              <span>Backend Web Service</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Node.js + Express REST API serving custom esports data endpoints.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-[#1e293b] space-y-1">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Database className="w-4 h-4 text-amber-400" />
              <span>Database Engine</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Supabase PostgreSQL (861+ real pro matches, 53 official teams).
            </p>
          </div>
        </div>
      </div>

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

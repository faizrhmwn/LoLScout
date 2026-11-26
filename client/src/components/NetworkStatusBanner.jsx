import React, { useState, useEffect } from 'react'
import { Wifi, WifiOff, Database, CheckCircle2 } from 'lucide-react'
import { offlineStorage } from '../services/offlineStorage'

export default function NetworkStatusBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [showReconnected, setShowReconnected] = useState(false)
  const [stats, setStats] = useState({ matchCount: 0, teamCount: 0 })

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      setShowReconnected(true)
      const timer = setTimeout(() => setShowReconnected(false), 4000)
      return () => clearTimeout(timer)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setShowReconnected(false)
      setStats(offlineStorage.getStats())
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Initial check
    if (!navigator.onLine) {
      setStats(offlineStorage.getStats())
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOnline && !showReconnected) return null

  if (showReconnected) {
    return (
      <div className="bg-emerald-600 text-white text-xs px-4 py-2 flex items-center justify-center gap-2 shadow-sm transition-all duration-300">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span className="font-semibold">Koneksi Kembali Online</span>
        <span className="text-emerald-100 hidden sm:inline">&bull; Data tersinkronisasi otomatis dengan server</span>
      </div>
    )
  }

  return (
    <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white text-xs px-4 py-2 flex items-center justify-between gap-3 shadow-md border-b border-amber-500/30">
      <div className="flex items-center gap-2">
        <WifiOff className="w-4 h-4 shrink-0 animate-pulse text-amber-200" />
        <div>
          <span className="font-bold tracking-wide">Mode Offline (Luring) Aktif</span>
          <span className="text-amber-100 ml-2 hidden sm:inline">
            Peramban tetap utuh — Data jadwal, draft, roster & analisis dimuat dari penyimpanan lokal.
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 bg-amber-800/60 px-2.5 py-1 rounded-lg border border-amber-400/20 text-[11px]">
        <Database className="w-3 h-3 text-amber-200" />
        <span className="font-medium text-amber-100">
          Cache Lokal Aktif
        </span>
      </div>
    </div>
  )
}

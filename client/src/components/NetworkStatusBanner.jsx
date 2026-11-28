import React, { useState, useEffect } from 'react'
import { WifiOff, Database, CheckCircle2 } from 'lucide-react'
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
      <div
        role="status"
        className="bg-paper-2 text-ink border-b border-rule text-xs px-4 py-2 flex items-center justify-center gap-2"
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
        <span className="font-semibold">Koneksi kembali online.</span>
        <span className="text-muted hidden sm:inline">Data tersinkronisasi otomatis dengan server.</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      className="bg-accent text-accent-ink text-xs px-4 py-2 flex items-center justify-between gap-3 border-b-2 border-rule-2"
    >
      <div className="flex items-center gap-2">
        <WifiOff className="w-4 h-4 shrink-0" />
        <div>
          <span className="font-bold">Mode Offline (Luring) Aktif.</span>
          <span className="ml-2 hidden sm:inline">
            Jadwal, draft, roster, dan analisis dimuat dari penyimpanan lokal ({stats.matchCount} match, {stats.teamCount} tim).
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0 bg-paper text-ink px-2.5 py-1 rounded-card border border-rule-2 text-xs font-medium">
        <Database className="w-3 h-3" />
        <span>Cache Lokal</span>
      </div>
    </div>
  )
}

import LoadingSpinner from '../components/LoadingSpinner'
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo'
import PwaInstallModal from '../components/PwaInstallModal'
import AuthModal from '../components/AuthModal'
import { useAuth } from '../context/AuthContext'
import {
  Bookmark, Trash2, Edit3, Check, X,
  Tv, Smartphone, ExternalLink, ArrowUpDown, LogIn, Shield
} from 'lucide-react'

export default function FavoritesPage() {
  const { user, loading: authLoading } = useAuth()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editNotes, setEditNotes] = useState('')
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [showInstallModal, setShowInstallModal] = useState(false)

  const [activeTab, setActiveTab] = useState('ALL')
  const [sortBy, setSortBy] = useState('RECENT')

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setIsInstalled(true)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    }
  }, [])

  function handleInstallTrigger() {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          setIsInstalled(true)
        }
        setDeferredPrompt(null)
      })
    } else {
      setShowInstallModal(true)
    }
  }

  async function loadFavorites(userId) {
    if (!userId) {
      setFavorites([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const data = await api.getFavorites(userId)
      setFavorites(data || [])
    } catch (e) {
      console.error('Error fetching favorites:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authLoading) return
    if (user?.id) {
      loadFavorites(user.id)
    } else {
      setFavorites([])
      setLoading(false)
    }
  }, [user?.id, authLoading])

  async function handleDelete(id) {
    if (!confirm('Remove team from favorites?')) return
    try {
      await api.removeFavorite(id)
      setFavorites(favorites.filter(f => f.id !== id))
    } catch (e) {
      alert(e.message)
    }
  }

  async function handleSaveNotes(id) {
    try {
      await api.updateFavorite(id, editNotes)
      setFavorites(favorites.map(f => f.id === id ? { ...f, notes: editNotes } : f))
      setEditingId(null)
    } catch (e) {
      alert(e.message)
    }
  }

  const filteredFavorites = favorites.filter(fav => {
    if (activeTab === 'ALL') return true
    return fav.team?.region === activeTab
  }).sort((a, b) => {
    if (sortBy === 'WINRATE') {
      return (b.stats?.winRate || 0) - (a.stats?.winRate || 0)
    }
    if (sortBy === 'NAME') {
      return (a.team?.name || '').localeCompare(b.team?.name || '')
    }
    return new Date(b.created_at) - new Date(a.created_at)
  })

  const totalTracked = favorites.length
  const avgWinRate = totalTracked > 0
    ? Math.round(favorites.reduce((acc, curr) => acc + (curr.stats?.winRate || 0), 0) / totalTracked)
    : 0

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner message="Loading your watchlist..." />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="pb-28 pt-16 px-4 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
        <div className="w-16 h-16 rounded-card bg-ink text-paper flex items-center justify-center mb-5">
          <Shield className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-display font-extrabold text-ink uppercase mb-2">Your Watchlist Awaits</h1>
        <p className="text-sm text-muted mb-6 leading-relaxed">
          Sign in to save your favorite teams and track their performance across the season.
        </p>
        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className="sport-btn-volt flex items-center gap-2 px-6 py-2.5 text-sm cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Sign In / Register
        </button>
        <p className="text-xs text-muted mt-4">
          Guests can still browse all{' '}
          <Link to="/matches" className="text-ink font-semibold underline">matches</Link> and{' '}
          <Link to="/teams" className="text-ink font-semibold underline">teams</Link>.
        </p>
        {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
      </div>
    )
  }

  return (
    <div className="pb-28 pt-6 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-6">
      {/* Top Summary & PWA Strip */}
      <section className="sport-bar-top sport-hair-bottom grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-rule">
        <div className="md:col-span-8 py-5 md:pr-6 flex flex-col justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-ink uppercase">
              Competitive Team Watchlist
            </h1>
            <p className="text-sm text-muted mt-1">
              Track schedules, match results, official VODs, and custom notes for your favorite teams.
            </p>
          </div>

          <div className="flex items-center gap-8 pt-3 sport-hair-top">
            <div>
              <span className="text-xs text-muted block">Total Teams</span>
              <span className="sport-figure text-3xl text-ink">{totalTracked} Teams</span>
            </div>
            <div>
              <span className="text-xs text-muted block">Avg. Win Rate</span>
              <span className="sport-figure text-3xl text-ink">{avgWinRate}%</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-4 py-5 md:pl-6 bg-paper-2 md:px-6 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-ink uppercase flex items-center gap-2">
              <Smartphone className="w-4 h-4" /> LoLScout Mobile PWA
            </h2>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Install on your home screen for quick offline access and direct match tracking.
            </p>
          </div>

          <button
            type="button"
            onClick={handleInstallTrigger}
            className="sport-btn-volt w-full py-2 px-3 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>{isInstalled ? 'App Installed' : 'Install PWA'}</span>
          </button>
        </div>
      </section>

      {/* Filter Tabs & Sort Controls */}
      <div className="py-3 sport-hair-bottom flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {['ALL', 'LCK', 'LPL', 'LEC', 'LCS', 'CBLOL', 'LCP'].map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer shrink-0 ${
                activeTab === tab
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink hover:bg-paper-2'
              }`}
            >
              {tab === 'ALL' ? 'All Regions' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="watchlist-sort" className="text-muted flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5" /> Sort by:
          </label>
          <select
            id="watchlist-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-8 bg-paper-2 border border-rule text-ink rounded-card px-2.5 text-xs focus:outline-none focus:border-focus cursor-pointer"
          >
            <option value="RECENT">Recently Added</option>
            <option value="WINRATE">Highest Win Rate</option>
            <option value="NAME">Team Name (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Main Watchlist Sheet */}
      {loading ? (
        <LoadingSpinner message="Loading favorites watchlist..." />
      ) : filteredFavorites.length === 0 ? (
        <div className="p-10 rounded-card sport-well text-center space-y-3">
          <Bookmark className="w-8 h-8 text-muted mx-auto" />
          <div className="space-y-1">
            <h3 className="font-display font-bold text-lg text-ink uppercase">No teams in this filter</h3>
            <p className="text-xs text-muted max-w-sm mx-auto">
              {favorites.length === 0
                ? 'Explore teams and bookmark your favorites to track their performance and VODs here.'
                : 'Try changing the region filter tab above to see other teams.'}
            </p>
          </div>
          {favorites.length === 0 && (
            <Link
              to="/teams"
              className="sport-btn-volt inline-flex items-center gap-2 px-4 py-2 text-xs"
            >
              Explore Teams
            </Link>
          )}
        </div>
      ) : (
        <div className="sport-bar-top sport-bar-bottom divide-y divide-rule">
          {filteredFavorites.map(fav => (
            <div key={fav.id} className="py-4 px-2 hover:bg-paper-2 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Link to={`/teams/${fav.team?.id}`} className="flex items-center gap-3 group">
                  <div className="w-11 h-11 rounded-card bg-paper-2 border border-rule p-1.5 flex items-center justify-center shrink-0">
                    <TeamLogo
                      alt={fav.team?.name}
                      shortName={fav.team?.short_name}
                      className="w-full h-full"
                    />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-ink group-hover:underline flex items-center gap-2">
                      {fav.team?.name}
                      <span className="sport-mono text-xs px-1.5 py-0.5 rounded-card bg-paper-2 border border-rule text-muted font-medium">
                        {fav.team?.short_name}
                      </span>
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                      <span className="font-semibold text-ink">{fav.team?.region}</span>
                      <span className="sport-mono">Seed #{fav.team?.standing_summer}</span>
                    </div>
                  </div>
                </Link>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  {fav.stats && (
                    <div className="flex items-center gap-2 text-xs">
                      <div className="px-2.5 py-1 bg-paper-2 border border-rule sport-mono">
                        <span className="text-muted mr-1.5">WR:</span>
                        <span className={`font-semibold ${fav.stats.winRate >= 50 ? 'text-ink bg-accent/60 px-1' : 'text-ink'}`}>
                          {fav.stats.winRate}%
                        </span>
                        <span className="text-muted ml-1">({fav.stats.wins}W-{fav.stats.losses}L)</span>
                      </div>

                      <div className="hidden sm:flex items-center gap-1">
                        {fav.stats.form?.map((r, i) => (
                          <span
                            key={i}
                            className={`w-5 h-5 rounded-card sport-mono text-xs font-bold flex items-center justify-center ${
                              r === 'W'
                                ? 'bg-accent text-accent-ink'
                                : 'bg-paper-2 border border-rule text-muted'
                            }`}
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(fav.id)
                        setEditNotes(fav.notes || '')
                      }}
                      className="p-1.5 rounded-card text-muted hover:text-ink hover:bg-paper-3 cursor-pointer"
                      title="Edit Notes"
                      aria-label="Edit Notes"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(fav.id)}
                      className="p-1.5 rounded-card text-muted hover:text-error hover:bg-paper-3 cursor-pointer"
                      title="Remove"
                      aria-label="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {fav.latestMatch && (
                <div className="p-3 bg-paper-2 border border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`px-2 py-0.5 text-xs font-semibold ${
                      fav.latestMatch.won
                        ? 'bg-accent text-accent-ink'
                        : 'bg-paper border border-rule text-muted'
                    }`}>
                      {fav.latestMatch.won ? 'Win' : 'Loss'}
                    </span>
                    <span className="text-ink font-semibold">vs {fav.latestMatch.opponent}</span>
                    <span className="sport-mono text-muted">({fav.latestMatch.score})</span>
                    <span className="sport-mono text-muted">[{fav.latestMatch.league}]</span>
                    <time className="sport-mono text-muted">
                      {new Date(fav.latestMatch.match_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </time>
                  </div>

                  <div className="flex items-center gap-2">
                    {fav.latestMatch.vod_url && (
                      <a
                        href={fav.latestMatch.vod_url}
                        target="_blank"
                        rel="noreferrer"
                        className="sport-btn-outline px-3 py-1 text-xs flex items-center gap-1.5"
                      >
                        <Tv className="w-3.5 h-3.5" /> Watch VOD
                      </a>
                    )}
                    <Link
                      to={`/matches/${fav.latestMatch.id}`}
                      className="sport-btn-volt px-3 py-1 text-xs flex items-center gap-1"
                    >
                      Draft <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}

              {editingId === fav.id ? (
                <div className="flex gap-2 pt-2 sport-hair-top">
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Add team notes..."
                    className="flex-1 h-9 px-3 rounded-card bg-paper-2 border border-rule text-xs text-ink focus:outline-none focus:border-focus"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveNotes(fav.id)}
                    className="sport-btn-volt px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    aria-label="Cancel"
                    className="sport-btn-outline px-2.5 py-1.5 text-xs cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="pt-2 sport-hair-top flex items-center justify-between text-xs text-muted">
                  <span className="text-ink-2">
                    “{fav.notes || 'No notes added yet'}”
                  </span>
                  <time className="sport-mono">
                    Added: {new Date(fav.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </time>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <PwaInstallModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        onInstall={handleInstallTrigger}
        hasPrompt={Boolean(deferredPrompt)}
      />
    </div>
  )
}

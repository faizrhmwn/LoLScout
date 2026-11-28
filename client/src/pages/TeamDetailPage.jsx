import LoadingSpinner from '../components/LoadingSpinner'
import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo'
import { ArrowLeft, Trophy, Bookmark, BookmarkCheck, Users, LogIn, Sword, Trees, Sparkles, Crosshair, Shield, ClipboardList } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import AuthModal from '../components/AuthModal'

const roleIconMap = {
  Top: Sword,
  Jungle: Trees,
  Mid: Sparkles,
  ADC: Crosshair,
  Support: Shield,
  Coach: ClipboardList
}

function PlayerAvatar({ ign, photoUrl }) {
  const [useProxy, setUseProxy] = useState(false)
  const [hasError, setHasError] = useState(false)
  const initials = (ign || '??').substring(0, 2).toUpperCase()

  if (!photoUrl || hasError) {
    return (
      <div className="w-16 h-16 rounded-card bg-paper-3 border border-rule flex items-center justify-center font-display font-bold text-base text-ink shrink-0 select-none">
        {initials}
      </div>
    )
  }

  const isExternal = typeof photoUrl === 'string' && photoUrl.startsWith('http')
  const currentSrc = useProxy && isExternal
    ? `/api/proxy-image?url=${encodeURIComponent(photoUrl)}`
    : photoUrl

  return (
    <div className="w-16 h-16 rounded-card overflow-hidden border border-rule bg-paper-2 shrink-0">
      <img
        src={currentSrc}
        alt={ign}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (isExternal && !useProxy) {
            setUseProxy(true)
          } else {
            setHasError(true)
          }
        }}
        className="w-full h-full object-cover object-top"
      />
    </div>
  )
}

export default function TeamDetailPage() {
  const { id } = useParams()
  const { user, loading: authLoading } = useAuth()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isFavorited, setIsFavorited] = useState(false)
  const [favoriteId, setFavoriteId] = useState(null)
  const [favLoading, setFavLoading] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const fetchPromises = [api.getTeamDetail(id)]
        if (user?.id) {
          fetchPromises.push(api.getFavorites(user.id))
        }

        const [tData, favs] = await Promise.all(fetchPromises)
        setTeam(tData)

        if (favs && Array.isArray(favs)) {
          const matchFav = favs.find(f => f.team?.id === id)
          if (matchFav) {
            setIsFavorited(true)
            setFavoriteId(matchFav.id)
          } else {
            setIsFavorited(false)
            setFavoriteId(null)
          }
        } else {
          setIsFavorited(false)
          setFavoriteId(null)
        }
      } catch (e) {
        console.error('Error loading team detail:', e)
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      loadData()
    }
  }, [id, user?.id, authLoading])

  async function toggleFavorite() {
    if (favLoading || !user) return
    setFavLoading(true)
    try {
      if (isFavorited && favoriteId) {
        await api.removeFavorite(favoriteId)
        setIsFavorited(false)
        setFavoriteId(null)
      } else {
        const created = await api.addFavorite(team.id, 'Cheering for 2026 Worlds!', user.id)
        setIsFavorited(true)
        setFavoriteId(created.id)
      }
    } catch (e) {
      alert(e.message)
    } finally {
      setFavLoading(false)
    }
  }

  if (loading) return <LoadingSpinner message="Loading team profile and player roster..." />

  if (!team) {
    return (
      <div className="py-24 text-center text-muted space-y-3">
        <p>Team not found.</p>
        <Link to="/teams" className="text-ink text-xs underline">Back to Teams</Link>
      </div>
    )
  }

  const roster = team.roster || []

  return (
    <div className="pb-28 pt-6 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-6">
      <Link to="/teams" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" /> Back to Teams
      </Link>

      {/* Team Header */}
      <section className="sport-well p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div className="w-24 h-24 p-2 rounded-card bg-paper border border-rule flex items-center justify-center shrink-0">
            <TeamLogo alt={team.name} shortName={team.short_name} className="w-20 h-20" />
          </div>
          <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="px-2.5 py-0.5 rounded-card bg-paper border border-rule text-ink text-xs font-semibold">
                {team.region} League
              </span>
              {team.standing_summer && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-card bg-accent text-accent-ink text-xs font-semibold sport-mono">
                  <Trophy className="w-3.5 h-3.5" /> Rank #{team.standing_summer}
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-ink uppercase">{team.name}</h1>
            <p className="text-sm text-ink-2 leading-relaxed max-w-2xl">{team.description}</p>
          </div>
          <button
            type="button"
            onClick={user ? toggleFavorite : () => setShowAuthModal(true)}
            disabled={favLoading}
            className={`px-4 py-2 text-sm flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
              isFavorited ? 'sport-btn-volt' : 'sport-btn-outline'
            }`}
          >
            {user ? (
              isFavorited ? <><BookmarkCheck className="w-4 h-4" /> Favorited</> : <><Bookmark className="w-4 h-4" /> Favorite</>
            ) : (
              <><LogIn className="w-4 h-4" /> Sign In</>
            )}
          </button>
          {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
        </div>
      </section>

      {/* Active Roster */}
      <section className="space-y-4">
        <div className="flex items-center justify-between sport-bar-bottom pb-2.5">
          <h2 className="text-xl font-display font-extrabold text-ink uppercase flex items-center gap-2">
            <Users className="w-4 h-4 text-ink" />
            Active 2026 Season Roster
          </h2>
          <span className="sport-mono text-xs text-muted">{roster.length} players</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roster.map((player, idx) => {
            const RoleIcon = roleIconMap[player.role] || Shield
            return (
              <div key={idx} className="p-4 bg-paper border border-rule hover:border-rule-2 hover:bg-paper-2 flex items-center gap-3.5 group">
                <PlayerAvatar ign={player.ign} photoUrl={player.photo_url} />
                <div className="flex-1 min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-card bg-paper-2 border border-rule text-ink">
                    <RoleIcon className="w-3 h-3" /> {player.role}
                  </span>
                  <p className="font-display font-bold text-lg text-ink truncate">{player.ign}</p>
                  {player.name && <p className="text-xs text-muted truncate">{player.name}</p>}
                </div>
                {player.nationality && (
                  <span className="sport-mono text-xs font-semibold px-2 py-1 rounded-card bg-paper-2 border border-rule text-muted shrink-0 self-start">
                    {player.nationality}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

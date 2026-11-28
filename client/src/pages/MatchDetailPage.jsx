import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo'
import TeamComparisonModal from '../components/TeamComparisonModal'
import LoadingSpinner from '../components/LoadingSpinner'
import { getChampIconUrl } from '../utils/championIcon'
import {
  ArrowLeft,
  Calendar,
  Clock,
  Swords,
  Play,
  ExternalLink,
  ChevronRight,
  Coins,
  Castle,
  Flame,
  Crown
} from 'lucide-react'

const ROLES = ['Top', 'Jungle', 'Mid', 'ADC', 'Support']

export default function MatchDetailPage() {
  const { id } = useParams()
  const [match, setMatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeGameIndex, setActiveGameIndex] = useState(0)
  const [showCompare, setShowCompare] = useState(false)

  useEffect(() => {
    async function fetchDetail() {
      try {
        const data = await api.getMatchDetail(id)
        if (data && !data.error && data.id) {
          setMatch(data)
        } else {
          setMatch(null)
        }
      } catch (e) {
        console.error('Match detail error:', e)
        setMatch(null)
      } finally {
        setLoading(false)
      }
    }
    fetchDetail()
  }, [id])

  if (loading) {
    return <LoadingSpinner message="Fetching series scoreboard and drafts..." />
  }

  if (!match || !match.team1 || !match.team2) {
    return (
      <div className="py-24 text-center max-w-md mx-auto px-4 space-y-4">
        <h2 className="text-2xl font-display font-extrabold text-ink uppercase">Match Not Found</h2>
        <Link
          to="/matches"
          className="sport-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Schedule
        </Link>
      </div>
    )
  }

  const formattedDate = match.match_date
    ? (() => {
        try {
          return new Date(match.match_date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })
        } catch {
          return match.match_date
        }
      })()
    : '2026 Season'

  const draft = match.draft || {}
  const isUpcoming = match.status === 'upcoming'
  const games = Array.isArray(draft.games) && draft.games.length > 0 ? draft.games : []

  const currentGame = games[activeGameIndex] || null
  const t1Picks = currentGame?.team1_picks || []
  const t1Bans = currentGame?.team1_bans || []
  const t2Picks = currentGame?.team2_picks || []
  const t2Bans = currentGame?.team2_bans || []

  const t1Stats = currentGame?.team1_stats || []
  const t2Stats = currentGame?.team2_stats || []

  const activeVodUrl = currentGame?.vod_url || 'https://www.youtube.com'

  const t1WonSeries = Number(match.team1_score) > Number(match.team2_score)
  const t2WonSeries = Number(match.team2_score) > Number(match.team1_score)

  return (
    <div className="min-h-screen bg-paper text-ink pb-28 pt-4 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-4">
      {/* Breadcrumb & Date Header */}
      <div className="flex items-center justify-between text-xs text-muted sport-hair-bottom pb-2.5">
        <div className="flex items-center gap-1.5">
          <Link to="/matches" className="hover:text-ink">Schedule</Link>
          <ChevronRight className="w-3 h-3 text-muted" />
          <Link
            to={`/matches?league=${encodeURIComponent(match.league)}`}
            className="text-ink font-semibold hover:underline"
          >
            {match.league}
          </Link>
          <ChevronRight className="w-3 h-3 text-muted" />
          <span className="font-semibold text-ink">{match.team1?.short_name} vs {match.team2?.short_name}</span>
        </div>
        <div className="flex items-center gap-1.5 sport-mono">
          <Calendar className="w-3.5 h-3.5 text-muted" />
          <time>{formattedDate}</time>
        </div>
      </div>

      {/* Series Header Banner */}
      <section className="sport-well p-5 flex items-center justify-between gap-4">
        <Link
          to={match.team1?.id ? `/teams/${match.team1.id}` : '/teams'}
          className="flex items-center gap-3 hover:opacity-85 group min-w-0 flex-1"
        >
          <div className="w-12 h-12 rounded-card bg-paper border border-rule p-1.5 flex items-center justify-center shrink-0">
            <TeamLogo
              alt={match.team1?.name}
              shortName={match.team1?.short_name}
              className="w-full h-full"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-xl text-ink group-hover:underline truncate">
              {match.team1?.name}
            </div>
            <div className="text-xs text-muted flex items-center gap-2">
              <span>{match.team1?.region}</span>
              <span className="sport-mono">{match.team1?.short_name}</span>
            </div>
          </div>
        </Link>

        <div className="text-center shrink-0 px-2">
          <Link
            to={`/matches?league=${encodeURIComponent(match.league)}`}
            className="text-xs font-semibold text-muted hover:text-ink block"
          >
            {match.league} {match.format || 'BO5'}
          </Link>
          <div className="sport-figure text-4xl sm:text-5xl text-ink my-1 flex items-center justify-center gap-2">
            <span className={t1WonSeries ? 'bg-accent text-accent-ink px-2 py-0.5' : ''}>
              {match.team1_score}
            </span>
            <span className="text-muted">:</span>
            <span className={t2WonSeries ? 'bg-accent text-accent-ink px-2 py-0.5' : ''}>
              {match.team2_score}
            </span>
          </div>
          <div className="text-xs font-medium text-muted capitalize">
            {match.status === 'finished' ? 'Final' : match.status}
          </div>
        </div>

        <Link
          to={match.team2?.id ? `/teams/${match.team2.id}` : '/teams'}
          className="flex items-center gap-3 justify-end text-right hover:opacity-85 group min-w-0 flex-1"
        >
          <div className="min-w-0">
            <div className="font-display font-bold text-xl text-ink group-hover:underline truncate">
              {match.team2?.name}
            </div>
            <div className="text-xs text-muted flex items-center justify-end gap-2">
              <span>{match.team2?.region}</span>
              <span className="sport-mono">{match.team2?.short_name}</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-card bg-paper border border-rule p-1.5 flex items-center justify-center shrink-0">
            <TeamLogo
              alt={match.team2?.name}
              shortName={match.team2?.short_name}
              className="w-full h-full"
            />
          </div>
        </Link>
      </section>

      {/* Compare Teams H2H Bar */}
      <div className="bg-paper-2 border border-rule rounded-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs text-ink-2">
          <Swords className="w-4 h-4 text-ink" />
          <span>
            Analisis Pertemuan Langsung: <strong className="text-ink">{match.team1?.short_name}</strong> vs <strong className="text-ink">{match.team2?.short_name}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowCompare(true)}
          className="sport-btn-volt flex items-center justify-center gap-2 px-4 py-1.5 text-xs whitespace-nowrap cursor-pointer"
        >
          <Swords className="w-3.5 h-3.5" />
          <span>Bandingkan Tim</span>
        </button>
      </div>

      {isUpcoming || games.length === 0 ? (
        <div className="sport-well rounded-card p-12 text-center space-y-3">
          <Clock className="w-8 h-8 text-ink mx-auto" />
          <div className="font-display text-lg font-bold text-ink uppercase">
            Match Scheduled (Upcoming)
          </div>
          <p className="text-xs text-muted max-w-md mx-auto">
            Full scoreboard, bans, player KDAs, and YouTube VODs will update live once this match commences on {formattedDate}.
          </p>
        </div>
      ) : (
        /* Sport Results Sheet Scoreboard */
        <section className="sport-bar-top sport-bar-bottom bg-paper">
          {/* Subheader Game Tabs + VOD Button */}
          <div className="bg-paper-2 px-4 py-2 sport-hair-bottom flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {games.map((g, idx) => {
                const active = activeGameIndex === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveGameIndex(idx)}
                    className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-accent text-accent-ink'
                        : 'text-muted hover:text-ink hover:bg-paper-3'
                    }`}
                  >
                    Game {g.game_num || idx + 1}
                  </button>
                )
              })}
            </div>

            <a
              href={activeVodUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sport-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Watch Game {currentGame?.game_num || activeGameIndex + 1} VOD</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Game Time & Patch Row */}
          <div className="px-4 py-2 sport-hair-bottom flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted">Game Time</span>
              <span className="sport-mono text-ink font-semibold text-sm">{currentGame?.duration || '30:25'}</span>
            </div>
            <div className="sport-mono text-muted">
              Patch {currentGame?.patch || 'v16.20'}
            </div>
          </div>

          {/* Teams Objective Stats & Draft Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-rule sport-hair-bottom">
            {/* Team 1 Side */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-lg text-ink">
                  {match.team1?.name}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-card ${
                    currentGame?.winner === 'team1'
                      ? 'bg-accent text-accent-ink'
                      : 'bg-paper-2 text-muted border border-rule'
                  }`}>
                    {currentGame?.winner === 'team1' ? 'Win' : 'Loss'}
                  </span>
                  <span className="text-xs text-muted border border-rule px-2 py-0.5 rounded-card">
                    Blue Side
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Kills">
                  <Swords className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team1_kills || 18}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Turrets Destroyed">
                  <Castle className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team1_towers || 10}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Dragons Slain">
                  <Flame className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team1_dragons || 3}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Barons Slain">
                  <Crown className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team1_barons || 1}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5 ml-auto" title="Total Gold">
                  <Coins className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team1_gold || '62.0k'}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs text-muted w-10">Bans:</span>
                <div className="flex items-center gap-1.5">
                  {t1Bans.map((champ, idx) => (
                    <div key={idx} className="relative" title={`Banned: ${champ}`}>
                      <img
                        src={getChampIconUrl(champ)}
                        alt={champ}
                        className="w-6 h-6 rounded-card border border-rule grayscale object-cover bg-paper-2"
                      />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-full h-0.5 bg-error rotate-45" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted w-10">Picks:</span>
                <div className="flex items-center gap-1.5">
                  {t1Picks.map((champ, idx) => (
                    <img
                      key={idx}
                      src={getChampIconUrl(champ)}
                      alt={champ}
                      title={`Picked: ${champ}`}
                      className="w-7 h-7 rounded-card border border-rule-2 object-cover bg-paper-2"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Team 2 Side */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-lg text-ink">
                  {match.team2?.name}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-card ${
                    currentGame?.winner === 'team2'
                      ? 'bg-accent text-accent-ink'
                      : 'bg-paper-2 text-muted border border-rule'
                  }`}>
                    {currentGame?.winner === 'team2' ? 'Win' : 'Loss'}
                  </span>
                  <span className="text-xs text-muted border border-rule px-2 py-0.5 rounded-card">
                    Red Side
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Kills">
                  <Swords className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team2_kills || 6}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Turrets Destroyed">
                  <Castle className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team2_towers || 3}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Dragons Slain">
                  <Flame className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team2_dragons || 1}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5" title="Barons Slain">
                  <Crown className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team2_barons || 0}</span>
                </div>
                <div className="bg-paper-2 px-2.5 py-1 rounded-card border border-rule flex items-center gap-1.5 ml-auto" title="Total Gold">
                  <Coins className="w-3.5 h-3.5 text-muted" />
                  <span className="sport-mono font-semibold text-ink">{currentGame?.team2_gold || '54.2k'}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs text-muted w-10">Bans:</span>
                <div className="flex items-center gap-1.5">
                  {t2Bans.map((champ, idx) => (
                    <div key={idx} className="relative" title={`Banned: ${champ}`}>
                      <img
                        src={getChampIconUrl(champ)}
                        alt={champ}
                        className="w-6 h-6 rounded-card border border-rule grayscale object-cover bg-paper-2"
                      />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-full h-0.5 bg-error rotate-45" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted w-10">Picks:</span>
                <div className="flex items-center gap-1.5">
                  {t2Picks.map((champ, idx) => (
                    <img
                      key={idx}
                      src={getChampIconUrl(champ)}
                      alt={champ}
                      title={`Picked: ${champ}`}
                      className="w-7 h-7 rounded-card border border-rule-2 object-cover bg-paper-2"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Player Scoreboard Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-rule">
            {/* Team 1 Players */}
            <div>
              <div className="bg-paper-2 px-4 py-2 sport-hair-bottom flex items-center justify-between text-xs font-semibold text-muted">
                <span>Player</span>
                <div className="flex items-center gap-8">
                  <span>KDA</span>
                  <span className="w-10 text-right">CS</span>
                </div>
              </div>
              <div className="divide-y divide-rule">
                {t1Picks.map((champ, idx) => {
                  const stat = t1Stats[idx] || {}
                  const playerName = stat.player || (match.team1?.roster && match.team1.roster[idx]?.ign) || 'Player'
                  const kda = stat.kda || '2/1/8'
                  const cs = stat.cs || 230
                  return (
                    <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-paper-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={getChampIconUrl(champ)}
                          alt={champ}
                          className="w-8 h-8 rounded-card border border-rule object-cover bg-paper-2"
                        />
                        <div>
                          <div className="font-semibold text-ink text-sm">{playerName}</div>
                          <div className="text-xs text-muted flex items-center gap-2">
                            <span className="font-medium text-ink-2">{ROLES[idx]}</span>
                            <span>{champ}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-8 sport-mono text-xs">
                        <span className="font-semibold text-ink">{kda}</span>
                        <span className="w-10 text-right text-muted font-medium">{cs}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Team 2 Players */}
            <div>
              <div className="bg-paper-2 px-4 py-2 sport-hair-bottom flex items-center justify-between text-xs font-semibold text-muted">
                <span>Player</span>
                <div className="flex items-center gap-8">
                  <span>KDA</span>
                  <span className="w-10 text-right">CS</span>
                </div>
              </div>
              <div className="divide-y divide-rule">
                {t2Picks.map((champ, idx) => {
                  const stat = t2Stats[idx] || {}
                  const playerName = stat.player || (match.team2?.roster && match.team2.roster[idx]?.ign) || 'Player'
                  const kda = stat.kda || '1/3/4'
                  const cs = stat.cs || 210
                  return (
                    <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-paper-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={getChampIconUrl(champ)}
                          alt={champ}
                          className="w-8 h-8 rounded-card border border-rule object-cover bg-paper-2"
                        />
                        <div>
                          <div className="font-semibold text-ink text-sm">{playerName}</div>
                          <div className="text-xs text-muted flex items-center gap-2">
                            <span className="font-medium text-ink-2">{ROLES[idx]}</span>
                            <span>{champ}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-8 sport-mono text-xs">
                        <span className="font-semibold text-ink">{kda}</span>
                        <span className="w-10 text-right text-muted font-medium">{cs}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {showCompare && (
        <TeamComparisonModal
          isOpen={showCompare}
          onClose={() => setShowCompare(false)}
          initialTeam1Id={match.team1?.id || match.team1_id}
          initialTeam2Id={match.team2?.id || match.team2_id}
        />
      )}
    </div>
  )
}

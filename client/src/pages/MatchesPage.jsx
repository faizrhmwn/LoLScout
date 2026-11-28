import LoadingSpinner from '../components/LoadingSpinner'
import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo'

const leagues = ['ALL', 'LCK', 'LPL', 'LEC', 'LCS', 'CBLOL', 'MSI', 'WORLDS']

export default function MatchesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [matches, setMatches] = useState([])

  const initLeague = (() => {
    const param = (searchParams.get('league') || '').toUpperCase()
    return leagues.includes(param) ? param : 'ALL'
  })()

  const [selectedLeague, setSelectedLeague] = useState(initLeague)
  const [selectedStatus] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 25

  useEffect(() => {
    const param = (searchParams.get('league') || '').toUpperCase()
    if (leagues.includes(param) && param !== selectedLeague) {
      setSelectedLeague(param)
    }
  }, [searchParams])

  function handleLeagueSelect(lg) {
    setSelectedLeague(lg)
    if (lg === 'ALL') {
      setSearchParams({})
    } else {
      setSearchParams({ league: lg })
    }
  }

  useEffect(() => {
    async function fetchMatches() {
      setLoading(true)
      try {
        const queryLeague = selectedLeague === 'ALL' ? 'All' : selectedLeague
        const queryStatus = selectedStatus === 'ALL' ? 'All' : selectedStatus.toLowerCase()
        const data = await api.getMatches(queryStatus, queryLeague)
        setMatches(data || [])
      } catch (err) {
        console.error('Fetch matches error:', err)
      } finally {
        setLoading(false)
      }
    }
    setCurrentPage(1)
    fetchMatches()
  }, [selectedStatus, selectedLeague])

  return (
    <div className="pb-28 pt-6 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-6">
      {/* Header & Filter Strip */}
      <section className="sport-bar-top sport-hair-bottom pt-5 pb-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-ink uppercase">
              Match Schedule & Results
            </h1>
            <p className="text-sm text-muted mt-1">
              Tier-1 competitive archive, match picks and bans data, and official YouTube VOD links.
            </p>
          </div>
          <div className="flex items-baseline gap-2 shrink-0">
            <span className="sport-figure text-3xl text-ink">{matches.length}</span>
            <span className="text-xs text-muted font-medium">Matches</span>
          </div>
        </div>

        {/* League Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-3 sport-hair-top">
          {leagues.map(lg => (
            <button
              key={lg}
              type="button"
              onClick={() => handleLeagueSelect(lg)}
              className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer shrink-0 ${
                selectedLeague === lg
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink hover:bg-paper-2'
              }`}
            >
              {lg === 'ALL' ? 'All Leagues' : lg}
            </button>
          ))}
        </div>
      </section>

      {/* Match Results Sheet */}
      <section className="sport-bar-top sport-bar-bottom divide-y divide-rule">
        {loading ? (
          <LoadingSpinner message="Loading pro match archive..." />
        ) : matches.length === 0 ? (
          <div className="py-16 text-center text-muted text-sm">
            No matches found matching the selected filter.
          </div>
        ) : (
          matches.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(m => {
            const dateStr = m.match_date
              ? new Date(m.match_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : '2026'
            const t1Won = Number(m.team1_score) > Number(m.team2_score)
            const t2Won = Number(m.team2_score) > Number(m.team1_score)

            return (
              <Link
                key={m.id}
                to={`/matches/${m.id}`}
                className="match-card-item py-4 px-2 block hover:bg-paper-2 group"
              >
                <div className="flex items-center justify-between text-xs text-muted mb-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-ink">{m.league}</span>
                    <span className="sport-mono">{m.format || 'BO3'}</span>
                    <span className="capitalize">{m.status}</span>
                  </div>
                  <time className="sport-mono">{dateStr}</time>
                </div>

                <div className="flex items-center justify-between gap-4">
                  {/* Team 1 */}
                  <div className="flex items-center gap-3 flex-1 justify-end text-right min-w-0">
                    <div className="min-w-0">
                      <span className={`text-sm truncate block group-hover:underline ${t1Won ? 'font-bold text-ink' : 'font-medium text-muted'}`}>
                        {m.team1?.name}
                      </span>
                      <span className="text-xs text-muted">{m.team1?.region}</span>
                    </div>
                    <div className="w-9 h-9 rounded-card bg-paper-2 border border-rule p-1.5 flex items-center justify-center shrink-0">
                      <TeamLogo
                        alt={m.team1?.name}
                        shortName={m.team1?.short_name}
                        className="w-full h-full"
                      />
                    </div>
                  </div>

                  {/* Score */}
                  <div className="px-3 py-1 bg-paper-2 border border-rule sport-mono font-semibold text-sm text-ink shrink-0 flex items-center gap-1.5">
                    <span className={t1Won ? 'bg-accent text-accent-ink px-1.5' : ''}>
                      {m.team1_score}
                    </span>
                    <span className="text-muted">:</span>
                    <span className={t2Won ? 'bg-accent text-accent-ink px-1.5' : ''}>
                      {m.team2_score}
                    </span>
                  </div>

                  {/* Team 2 */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-9 h-9 rounded-card bg-paper-2 border border-rule p-1.5 flex items-center justify-center shrink-0">
                      <TeamLogo
                        alt={m.team2?.name}
                        shortName={m.team2?.short_name}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className={`text-sm truncate block group-hover:underline ${t2Won ? 'font-bold text-ink' : 'font-medium text-muted'}`}>
                        {m.team2?.name}
                      </span>
                      <span className="text-xs text-muted">{m.team2?.region}</span>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })
        )}

        {/* Pagination Controls */}
        {!loading && matches.length > pageSize && (
          <div className="py-4 px-2 bg-paper-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
            <div className="sport-mono">
              Showing {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, matches.length)} of {matches.length} matches
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="sport-btn-outline px-3 py-1.5 text-xs cursor-pointer"
              >
                Prev
              </button>
              <span className="sport-mono px-3 py-1.5 rounded-card bg-paper border border-rule text-ink font-semibold">
                Page {currentPage} of {Math.ceil(matches.length / pageSize)}
              </span>
              <button
                type="button"
                disabled={currentPage === Math.ceil(matches.length / pageSize)}
                onClick={() => { setCurrentPage(p => Math.min(Math.ceil(matches.length / pageSize), p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="sport-btn-outline px-3 py-1.5 text-xs cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

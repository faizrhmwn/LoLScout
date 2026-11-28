import LoadingSpinner from '../components/LoadingSpinner'
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo'
import { Trophy, Activity } from 'lucide-react'

export default function HomePage() {
  const [matches, setMatches] = useState([])
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const [mRes, tRes] = await Promise.all([
          api.getMatches(),
          api.getTeams()
        ])
        setMatches(mRes || [])
        setTeams(tRes || [])
      } catch (e) {
        console.error('Home load error:', e)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const finishedMatches = matches.filter(m => m.status === 'finished').slice(0, 5)
  const regionOrder = ['LCK', 'LPL', 'LEC', 'LCS', 'LCP', 'CBLOL']
  const summerChampions = teams
    .filter(t => t.standing_summer === 1)
    .sort((a, b) => {
      const idxA = regionOrder.indexOf(a.region)
      const idxB = regionOrder.indexOf(b.region)
      return (idxA !== -1 ? idxA : 99) - (idxB !== -1 ? idxB : 99)
    })

  return (
    <div className="pb-28 pt-6 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-8">
      {/* Worlds 2026 Champion Band (Sport Ink Band) */}
      <section className="champion-banner bg-ink text-paper p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-card bg-paper p-2 flex items-center justify-center shrink-0">
              <img
                src="/logos/BLG.png"
                alt="Bilibili Gaming"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-3 text-xs text-paper/80">
                <span className="inline-flex items-center gap-1.5 font-semibold text-accent-ink bg-accent px-2 py-0.5 rounded-card">
                  <Trophy className="w-3.5 h-3.5" />
                  Worlds 2026 Champion
                </span>
                <time className="sport-mono">Nov 14, 2026</time>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-paper uppercase leading-none pt-1">
                <Link
                  to="/teams/12530003-9489-4d52-81dc-23bccbbfec75"
                  className="hover:underline decoration-accent underline-offset-4"
                >
                  Bilibili Gaming
                </Link>{' '}
                Win Worlds 2026
              </h2>
              <p className="text-sm text-paper/80 max-w-xl">
                BLG defeated Gen.G 3-1 in the Grand Finals to claim the 2026 World Championship.
              </p>
            </div>
          </div>

          <div className="shrink-0 self-start sm:self-center">
            <Link
              to="/matches/a337a293-eb21-48b6-9bf5-039ccc373e82"
              className="sport-btn-volt px-4 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>Final Details</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Overview & Figures Strip (Sport Two-Weight Rule Sheet) */}
      <section className="sport-bar-top sport-hair-bottom grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-rule">
        <div className="md:col-span-6 py-5 md:pr-6 flex flex-col justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-ink uppercase">
              LoLScout Competitive Hub
            </h1>
            <p className="text-sm text-muted mt-1.5">
              Official pro match tracker, VODs, draft records, and Tier-1 team directory.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Link
              to="/matches"
              className="sport-btn-volt px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              Schedule & Results
            </Link>
            <Link
              to="/teams"
              className="sport-btn-outline px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              All {teams.length > 0 ? teams.length : 53} Teams
            </Link>
          </div>
        </div>

        <div className="md:col-span-3 py-5 md:px-6 flex flex-col justify-between">
          <span className="text-xs font-medium text-muted">Match Database</span>
          <div className="mt-2">
            <span className="sport-figure text-5xl text-ink block">{matches.length}</span>
            <span className="text-xs text-muted mt-1 block">Real Pro Matches</span>
          </div>
        </div>

        <div className="md:col-span-3 py-5 md:pl-6 flex flex-col justify-between bg-paper-2 md:px-6">
          <span className="text-xs font-medium text-muted">Registered Teams</span>
          <div className="mt-2">
            <span className="sport-figure text-5xl text-ink block">{teams.length}</span>
            <span className="text-xs text-muted mt-1 block">Major & LCP Regions</span>
          </div>
        </div>
      </section>

      {/* Main Results Grid: Recent Matches & Regional Champions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Matches Results Sheet */}
        <section className="lg:col-span-8">
          <div className="pb-2.5 sport-bar-bottom flex items-center justify-between">
            <h2 className="text-xl font-display font-extrabold text-ink uppercase flex items-center gap-2">
              <Activity className="w-4 h-4 text-ink" />
              Recent Matches & Scores
            </h2>
            <Link to="/matches" className="text-xs font-semibold text-ink hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-rule sport-hair-bottom">
            {loading ? (
              <LoadingSpinner message="Loading 2026 competitive overview..." />
            ) : finishedMatches.map(m => {
              const dateStr = m.match_date
                ? new Date(m.match_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                : '2026'
              const t1Won = Number(m.team1_score) > Number(m.team2_score)
              const t2Won = Number(m.team2_score) > Number(m.team1_score)

              return (
                <Link
                  key={m.id}
                  to={`/matches/${m.id}`}
                  className="py-3.5 px-2 block hover:bg-paper-2 group"
                >
                  <div className="flex items-center justify-between text-xs text-muted mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{m.league}</span>
                      <span className="sport-mono">{m.format || 'BO3'}</span>
                    </div>
                    <time className="sport-mono">{dateStr}</time>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-1 justify-end text-right min-w-0">
                      <span className={`text-sm truncate ${t1Won ? 'font-bold text-ink' : 'font-medium text-muted'} group-hover:underline`}>
                        {m.team1?.name}
                      </span>
                      <div className="w-8 h-8 rounded-card bg-paper-2 border border-rule p-1 flex items-center justify-center shrink-0">
                        <TeamLogo
                          alt={m.team1?.name}
                          shortName={m.team1?.short_name}
                          className="w-full h-full"
                        />
                      </div>
                    </div>

                    <div className="px-2.5 py-1 bg-paper-2 border border-rule sport-mono font-semibold text-sm text-ink shrink-0 flex items-center gap-1">
                      <span className={t1Won ? 'bg-accent text-accent-ink px-1' : ''}>
                        {m.team1_score}
                      </span>
                      <span className="text-muted">:</span>
                      <span className={t2Won ? 'bg-accent text-accent-ink px-1' : ''}>
                        {m.team2_score}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <div className="w-8 h-8 rounded-card bg-paper-2 border border-rule p-1 flex items-center justify-center shrink-0">
                        <TeamLogo
                          alt={m.team2?.name}
                          shortName={m.team2?.short_name}
                          className="w-full h-full"
                        />
                      </div>
                      <span className={`text-sm truncate ${t2Won ? 'font-bold text-ink' : 'font-medium text-muted'} group-hover:underline`}>
                        {m.team2?.name}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Top Regional Seeds / Champions */}
        <section className="lg:col-span-4">
          <div className="pb-2.5 sport-bar-bottom flex items-center justify-between">
            <h2 className="text-xl font-display font-extrabold text-ink uppercase flex items-center gap-2">
              <Trophy className="w-4 h-4 text-ink" />
              Regional #1 Seeds
            </h2>
            <Link to="/teams" className="text-xs font-semibold text-ink hover:underline">
              All Teams
            </Link>
          </div>

          <div className="divide-y divide-rule sport-hair-bottom">
            {summerChampions.map(t => (
              <Link
                key={t.id}
                to={`/teams/${t.id}`}
                className="py-3 px-2 flex items-center justify-between hover:bg-paper-2 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-card bg-paper-2 border border-rule p-1 flex items-center justify-center shrink-0">
                    <TeamLogo
                      alt={t.name}
                      shortName={t.short_name}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-ink group-hover:underline truncate">
                      {t.name}
                    </h3>
                    <span className="text-xs text-muted block">{t.region} Circuit 2026</span>
                  </div>
                </div>

                <span className="sport-mono text-xs font-semibold px-2 py-0.5 rounded-card bg-accent text-accent-ink shrink-0">
                  Seed #1
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

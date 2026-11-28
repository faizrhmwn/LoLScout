import LoadingSpinner from '../components/LoadingSpinner'
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo'
import TeamComparisonModal from '../components/TeamComparisonModal'
import { ChevronRight, Swords } from 'lucide-react'

const REGIONS = ['ALL', 'LCK', 'LPL', 'LEC', 'LCS', 'CBLOL', 'LCP']

export default function TeamsPage() {
  const [teams, setTeams] = useState([])
  const [selectedRegion, setSelectedRegion] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [showCompareModal, setShowCompareModal] = useState(false)

  useEffect(() => {
    async function fetchTeams() {
      setLoading(true)
      try {
        const data = await api.getTeams(selectedRegion === 'ALL' ? undefined : selectedRegion)
        setTeams(data || [])
      } catch (err) {
        console.error('Fetch teams error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchTeams()
  }, [selectedRegion])

  return (
    <div className="pb-28 pt-6 px-4 sm:px-6 max-w-[1440px] mx-auto space-y-6">
      {/* Header & Region Tabs */}
      <section className="sport-bar-top sport-hair-bottom pt-5 pb-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-ink uppercase">
              Pro Teams Directory 2026
            </h1>
            <p className="text-sm text-muted mt-1">
              Active 5-role starting rosters across Tier-1 major regions and international circuits.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="sport-btn-volt flex items-center gap-2 px-4 py-2 text-sm cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>Bandingkan 2 Tim (H2H)</span>
            </button>
            <div className="flex items-baseline gap-1.5 px-2">
              <span className="sport-figure text-2xl text-ink">{teams.length}</span>
              <span className="text-xs text-muted font-medium">Teams</span>
            </div>
          </div>
        </div>

        {/* Region Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-3 sport-hair-top">
          {REGIONS.map(reg => (
            <button
              key={reg}
              type="button"
              onClick={() => setSelectedRegion(reg)}
              className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer shrink-0 ${
                selectedRegion === reg
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink hover:bg-paper-2'
              }`}
            >
              {reg === 'ALL' ? 'All Regions' : reg}
            </button>
          ))}
        </div>
      </section>

      {/* Teams Grid */}
      {loading ? (
        <LoadingSpinner message="Loading team directory and 2026 rosters..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map(t => (
            <Link
              key={t.id}
              to={`/teams/${t.id}`}
              className="team-card-item p-4 rounded-card bg-paper border border-rule hover:border-rule-2 hover:bg-paper-2 block group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-ink">
                  {t.region}
                </span>
                {t.standing_summer === 1 ? (
                  <span className="sport-mono text-xs font-semibold px-2 py-0.5 rounded-card bg-accent text-accent-ink">
                    Seed #1
                  </span>
                ) : (
                  <span className="sport-mono text-xs text-muted">
                    Seed #{t.standing_summer}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-card bg-paper-2 border border-rule p-1.5 flex items-center justify-center shrink-0">
                  <TeamLogo
                    alt={t.name}
                    shortName={t.short_name}
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-lg text-ink group-hover:underline truncate">
                    {t.name}
                  </h3>
                  <span className="sport-mono text-xs text-muted">Code: {t.short_name}</span>
                </div>
              </div>

              {t.roster && t.roster.length > 0 && (
                <div className="pt-2.5 sport-hair-top flex items-center justify-between text-xs text-muted">
                  <span className="truncate">
                    Lineup: {t.roster.map(p => p.ign).join(', ')}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted group-hover:text-ink shrink-0 ml-1" />
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      {showCompareModal && (
        <TeamComparisonModal
          isOpen={showCompareModal}
          onClose={() => setShowCompareModal(false)}
        />
      )}
    </div>
  )
}

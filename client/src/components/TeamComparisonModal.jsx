import React, { useState, useEffect, useMemo } from 'react'
import {
  X,
  Swords,
  History,
  ArrowRightLeft,
  Save,
  Database,
  Flame,
  Ban,
  UserCheck,
  Sword,
  Trees,
  Sparkles,
  Crosshair,
  Shield
} from 'lucide-react'
import { api } from '../services/api'
import { offlineStorage } from '../services/offlineStorage'
import TeamLogo from './TeamLogo'
import { getChampIconUrl } from '../utils/championIcon'

const ROLES = ['Top', 'Jungle', 'Mid', 'ADC', 'Support']

const roleIconMap = {
  Top: Sword,
  Jungle: Trees,
  Mid: Sparkles,
  ADC: Crosshair,
  Support: Shield
}

function PlayerPhoto({ ign, photoUrl }) {
  const [hasError, setHasError] = useState(false)
  const initials = (ign || '??').substring(0, 2).toUpperCase()

  if (!photoUrl || hasError) {
    return (
      <div className="w-12 h-12 rounded-card bg-paper-3 border border-rule flex items-center justify-center font-display font-bold text-sm text-ink shrink-0 select-none">
        {initials}
      </div>
    )
  }

  return (
    <div className="w-12 h-12 rounded-card overflow-hidden border border-rule bg-paper-2 shrink-0">
      <img
        src={photoUrl}
        alt={ign}
        onError={() => setHasError(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  )
}

export default function TeamComparisonModal({
  isOpen,
  onClose,
  initialTeam1Id = null,
  initialTeam2Id = null
}) {
  const [teams, setTeams] = useState([])
  const [matches, setMatches] = useState([])
  const [team1Id, setTeam1Id] = useState(initialTeam1Id || '')
  const [team2Id, setTeam2Id] = useState(initialTeam2Id || '')
  const [team1Detail, setTeam1Detail] = useState(null)
  const [team2Detail, setTeam2Detail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [isLoadedFromOffline, setIsLoadedFromOffline] = useState(false)
  const [activeTab, setActiveTab] = useState('ROSTER')

  useEffect(() => {
    if (!isOpen) return
    let isMounted = true

    async function initData() {
      setLoading(true)
      try {
        const [teamsData, matchesData] = await Promise.all([
          api.getTeams('All'),
          api.getMatches('All', 'All')
        ])

        if (!isMounted) return
        setTeams(teamsData || [])
        setMatches(matchesData || [])

        if (!initialTeam1Id && teamsData?.length > 0) {
          const t1 = teamsData.find(t => t.short_name === 'BLG' || t.short_name === 'T1') || teamsData[0]
          setTeam1Id(t1?.id || '')
        }
        if (!initialTeam2Id && teamsData?.length > 1) {
          const t2 = teamsData.find(t => t.short_name === 'GEN') || teamsData[1]
          setTeam2Id(t2?.id || '')
        }
      } catch (err) {
        console.warn('Error loading teams for comparison, checking offline:', err)
        const last = offlineStorage.getLastComparison()
        if (last && isMounted) {
          setIsLoadedFromOffline(true)
          setTeam1Detail(last.team1)
          setTeam2Detail(last.team2)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initData()
    return () => { isMounted = false }
  }, [isOpen, initialTeam1Id, initialTeam2Id])

  useEffect(() => {
    if (!team1Id) return
    api.getTeamDetail(team1Id)
      .then(d => setTeam1Detail(d))
      .catch(e => console.warn('Failed to load team 1 detail:', e))
  }, [team1Id])

  useEffect(() => {
    if (!team2Id) return
    api.getTeamDetail(team2Id)
      .then(d => setTeam2Detail(d))
      .catch(e => console.warn('Failed to load team 2 detail:', e))
  }, [team2Id])

  const h2hData = useMemo(() => {
    if (!team1Detail || !team2Detail || !matches.length) {
      return { t1Wins: 0, t2Wins: 0, totalMatches: 0, matchHistory: [] }
    }

    const t1Names = [team1Detail.name, team1Detail.short_name].filter(Boolean)
    const t2Names = [team2Detail.name, team2Detail.short_name].filter(Boolean)

    const relevant = matches.filter(m => {
      const m1Name = m.team1?.name || m.team1?.short_name
      const m2Name = m.team2?.name || m.team2?.short_name
      const m1Id = m.team1?.id || m.team1_id
      const m2Id = m.team2?.id || m.team2_id

      const hasT1 = t1Names.includes(m1Name) || t1Names.includes(m2Name) || m1Id === team1Detail.id || m2Id === team1Detail.id
      const hasT2 = t2Names.includes(m1Name) || t2Names.includes(m2Name) || m1Id === team2Detail.id || m2Id === team2Detail.id

      return hasT1 && hasT2
    })

    let t1Wins = 0
    let t2Wins = 0

    relevant.forEach(m => {
      const isT1Team1 = t1Names.includes(m.team1?.name) || m.team1?.id === team1Detail.id
      const score1 = Number(m.team1_score ?? m.score_team1 ?? 0)
      const score2 = Number(m.team2_score ?? m.score_team2 ?? 0)

      if (score1 > score2) {
        if (isT1Team1) t1Wins++
        else t2Wins++
      } else if (score2 > score1) {
        if (isT1Team1) t2Wins++
        else t1Wins++
      }
    })

    return {
      t1Wins,
      t2Wins,
      totalMatches: relevant.length,
      matchHistory: relevant.slice(0, 8)
    }
  }, [team1Detail, team2Detail, matches])

  const pickBanStats = useMemo(() => {
    function computeForTeam(team) {
      if (!team) return { topPicks: [], topBans: [] }
      const pickCounts = {}
      const banCounts = {}
      const tNames = [team.name, team.short_name].filter(Boolean)

      matches.forEach(m => {
        const m1Name = m.team1?.name || m.team1?.short_name
        const m2Name = m.team2?.name || m.team2?.short_name
        const m1Id = m.team1?.id || m.team1_id
        const m2Id = m.team2?.id || m.team2_id

        const isT1 = tNames.includes(m1Name) || m1Id === team.id
        const isT2 = tNames.includes(m2Name) || m2Id === team.id
        if (!isT1 && !isT2) return

        const games = m.draft?.games || []
        games.forEach(g => {
          const picks = isT1 ? (g.team1_picks || []) : (g.team2_picks || [])
          const bans = isT1 ? (g.team1_bans || []) : (g.team2_bans || [])

          picks.forEach(p => { if (p) pickCounts[p] = (pickCounts[p] || 0) + 1 })
          bans.forEach(b => { if (b) banCounts[b] = (banCounts[b] || 0) + 1 })
        })
      })

      const topPicks = Object.entries(pickCounts)
        .map(([champ, count]) => ({ champ, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      const topBans = Object.entries(banCounts)
        .map(([champ, count]) => ({ champ, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      return { topPicks, topBans }
    }

    return {
      team1: computeForTeam(team1Detail),
      team2: computeForTeam(team2Detail)
    }
  }, [team1Detail, team2Detail, matches])

  const teamWinrates = useMemo(() => {
    function computeWinrate(team) {
      if (!team || !matches.length) return null
      const tNames = [team.name, team.short_name].filter(Boolean)
      let wins = 0
      let total = 0

      matches.forEach(m => {
        const m1Name = m.team1?.name || m.team1?.short_name
        const m2Name = m.team2?.name || m.team2?.short_name
        const m1Id = m.team1?.id
        const m2Id = m.team2?.id

        const isT1 = tNames.includes(m1Name) || m1Id === team.id
        const isT2 = tNames.includes(m2Name) || m2Id === team.id
        if (!isT1 && !isT2) return

        const score1 = Number(m.team1_score ?? 0)
        const score2 = Number(m.team2_score ?? 0)
        if (m.status !== 'finished' || (score1 === 0 && score2 === 0)) return

        total++
        if (isT1 && score1 > score2) wins++
        else if (isT2 && score2 > score1) wins++
      })

      if (total === 0) return null
      return { rate: Math.round((wins / total) * 100), wins, total }
    }

    return {
      team1: computeWinrate(team1Detail),
      team2: computeWinrate(team2Detail)
    }
  }, [team1Detail, team2Detail, matches])

  const handleSaveToOffline = () => {
    if (!team1Detail || !team2Detail) return
    offlineStorage.saveLastComparison({
      team1: team1Detail,
      team2: team2Detail,
      h2h: h2hData,
      pickBan: pickBanStats,
      savedAt: new Date().toISOString()
    })
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 3000)
  }

  const handleSwap = () => {
    const tempId = team1Id
    setTeam1Id(team2Id)
    setTeam2Id(tempId)
  }

  if (!isOpen) return null

  const roster1 = (team1Detail?.roster || []).slice(0, 5)
  const roster2 = (team2Detail?.roster || []).slice(0, 5)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-ink/70 overflow-y-auto"
    >
      <div className="bg-paper border-2 border-rule-2 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 sport-bar-bottom bg-paper-2 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-card bg-ink text-paper flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 id="compare-modal-title" className="text-lg sm:text-xl font-display font-extrabold text-ink uppercase">
                Team Head-to-Head & Pick-Ban Analyzer
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Perbandingan roster per posisi, rekor pertemuan langsung, dan statistik pick/ban
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveToOffline}
              className="sport-btn-volt flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {savedSuccess ? 'Tersimpan Offline' : 'Simpan ke Lokal'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-card border border-rule bg-paper text-muted hover:text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Team Selectors & VS Scoreboard */}
          <div className="p-4 sport-well space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-end">
              <div className="sm:col-span-5 space-y-1">
                <label htmlFor="select-team-1" className="text-xs font-medium text-muted block">
                  Tim 1 (Blue Side)
                </label>
                <select
                  id="select-team-1"
                  value={team1Id}
                  onChange={e => setTeam1Id(e.target.value)}
                  className="w-full h-10 bg-paper border border-rule text-ink text-xs rounded-card px-3 focus:outline-none focus:border-focus"
                >
                  <option value="">Pilih Tim 1</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.region}] {t.name} ({t.short_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={handleSwap}
                  title="Tukar Posisi Tim"
                  aria-label="Swap teams"
                  className="w-10 h-10 rounded-card bg-paper border border-rule hover:border-rule-2 text-ink flex items-center justify-center cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="sm:col-span-5 space-y-1">
                <label htmlFor="select-team-2" className="text-xs font-medium text-muted block">
                  Tim 2 (Red Side)
                </label>
                <select
                  id="select-team-2"
                  value={team2Id}
                  onChange={e => setTeam2Id(e.target.value)}
                  className="w-full h-10 bg-paper border border-rule text-ink text-xs rounded-card px-3 focus:outline-none focus:border-focus"
                >
                  <option value="">Pilih Tim 2</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.region}] {t.name} ({t.short_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isLoadedFromOffline && (
              <div className="flex items-center justify-between text-xs bg-accent text-accent-ink px-3 py-2 rounded-card font-medium">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  Analisis dimuat dari data offline yang tersimpan sebelumnya.
                </span>
                <span>Mode Luring</span>
              </div>
            )}

            {team1Detail && team2Detail && (
              <div className="flex items-center justify-between pt-4 sport-hair-top gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 p-1.5 rounded-card bg-paper border border-rule flex items-center justify-center shrink-0">
                    <TeamLogo
                      src={team1Detail.logo_url}
                      alt={team1Detail.name}
                      shortName={team1Detail.short_name}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-ink text-lg truncate">{team1Detail.name}</h3>
                    <div className="text-xs text-muted flex items-center gap-2">
                      <span>{team1Detail.region}</span>
                      <span className="sport-mono">Seed #{team1Detail.standing_summer || 1}</span>
                    </div>
                  </div>
                </div>

                <div className="text-center px-3 shrink-0">
                  <div className="text-xs font-medium text-muted">
                    Head-to-Head
                  </div>
                  <div className="sport-figure text-3xl sm:text-4xl text-ink mt-0.5">
                    <span className={h2hData.t1Wins > h2hData.t2Wins ? 'bg-accent text-accent-ink px-1.5' : ''}>
                      {h2hData.t1Wins}
                    </span>
                    <span className="text-muted mx-1.5">-</span>
                    <span className={h2hData.t2Wins > h2hData.t1Wins ? 'bg-accent text-accent-ink px-1.5' : ''}>
                      {h2hData.t2Wins}
                    </span>
                  </div>
                  <span className="text-xs text-muted block mt-1">
                    {h2hData.totalMatches > 0
                      ? `${h2hData.totalMatches} Pertemuan`
                      : 'Pertemuan Pertama'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-right min-w-0">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-ink text-lg truncate">{team2Detail.name}</h3>
                    <div className="text-xs text-muted flex items-center justify-end gap-2">
                      <span>{team2Detail.region}</span>
                      <span className="sport-mono">Seed #{team2Detail.standing_summer || 1}</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 p-1.5 rounded-card bg-paper border border-rule flex items-center justify-center shrink-0">
                    <TeamLogo
                      src={team2Detail.logo_url}
                      alt={team2Detail.name}
                      shortName={team2Detail.short_name}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 sport-bar-bottom pb-2 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab('ROSTER')}
              className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'ROSTER'
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink hover:bg-paper-2'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Roster & Winrate</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PICKBAN')}
              className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'PICKBAN'
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink hover:bg-paper-2'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Pick & Ban Champions</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('H2H')}
              className={`px-3 py-1.5 rounded-card text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'H2H'
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink hover:bg-paper-2'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Riwayat ({h2hData.totalMatches})</span>
            </button>
          </div>

          {/* VIEW 1: ROSTER & WINRATE COMPARISON */}
          {activeTab === 'ROSTER' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted px-1 pb-1">
                <span>Roster 5 Posisi Utama 2026</span>
                <span>Tim Winrate (Data Real)</span>
              </div>

              <div className="sport-bar-top sport-hair-bottom divide-y divide-rule">
                {ROLES.map((roleName, idx) => {
                  const p1 = roster1[idx]
                  const p2 = roster2[idx]
                  const wr1 = teamWinrates.team1
                  const wr2 = teamWinrates.team2
                  const RoleIcon = roleIconMap[roleName] || Shield

                  return (
                    <div
                      key={roleName}
                      className="py-3 px-2 grid grid-cols-1 sm:grid-cols-11 gap-3 items-center hover:bg-paper-2"
                    >
                      {/* Player 1 */}
                      <div className="sm:col-span-5 flex items-center gap-3">
                        <PlayerPhoto ign={p1?.ign} photoUrl={p1?.photo_url} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-ink text-base truncate">
                              {p1?.ign || 'Unknown'}
                            </span>
                            {p1?.nationality && (
                              <span className="text-xs font-medium text-muted border border-rule px-1.5 py-0.5 rounded-card">
                                {p1.nationality}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted truncate">{p1?.name || '-'}</p>
                          <div className="mt-1">
                            {wr1 ? (
                              <span className="sport-mono text-xs font-semibold text-ink bg-paper-2 border border-rule px-2 py-0.5 rounded-card inline-block">
                                WR {wr1.rate}% ({wr1.wins}W / {wr1.total - wr1.wins}L)
                              </span>
                            ) : (
                              <span className="text-xs text-muted">Data WR tidak tersedia</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Role in Center */}
                      <div className="sm:col-span-1 flex flex-col items-center justify-center py-1">
                        <div className="w-8 h-8 rounded-card bg-paper-2 border border-rule flex items-center justify-center text-ink">
                          <RoleIcon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-semibold text-muted mt-1">
                          {roleName}
                        </span>
                      </div>

                      {/* Player 2 */}
                      <div className="sm:col-span-5 flex items-center justify-end gap-3 text-right">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-end gap-2">
                            {p2?.nationality && (
                              <span className="text-xs font-medium text-muted border border-rule px-1.5 py-0.5 rounded-card">
                                {p2.nationality}
                              </span>
                            )}
                            <span className="font-display font-bold text-ink text-base truncate">
                              {p2?.ign || 'Unknown'}
                            </span>
                          </div>
                          <p className="text-xs text-muted truncate">{p2?.name || '-'}</p>
                          <div className="mt-1">
                            {wr2 ? (
                              <span className="sport-mono text-xs font-semibold text-ink bg-paper-2 border border-rule px-2 py-0.5 rounded-card inline-block">
                                WR {wr2.rate}% ({wr2.wins}W / {wr2.total - wr2.wins}L)
                              </span>
                            ) : (
                              <span className="text-xs text-muted">Data WR tidak tersedia</span>
                            )}
                          </div>
                        </div>
                        <PlayerPhoto ign={p2?.ign} photoUrl={p2?.photo_url} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* VIEW 2: PICK & BAN CHAMPIONS ANALYSIS */}
          {activeTab === 'PICKBAN' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { detail: team1Detail, stats: pickBanStats.team1, fallback: 'Tim 1' },
                  { detail: team2Detail, stats: pickBanStats.team2, fallback: 'Tim 2' }
                ].map((side, sIdx) => (
                  <div key={sIdx} className="p-4 sport-well space-y-4">
                    <div className="flex items-center justify-between sport-hair-bottom pb-2.5">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-ink" />
                        <h4 className="font-display font-bold text-ink text-base uppercase">
                          {side.detail?.short_name || side.fallback} Pick & Ban
                        </h4>
                      </div>
                      <span className="text-xs text-muted font-medium">
                        Riwayat Match
                      </span>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-ink block">
                        Top 5 Most Picked:
                      </span>
                      {side.stats.topPicks.length > 0 ? (
                        <div className="grid grid-cols-5 gap-2">
                          {side.stats.topPicks.map((item, i) => (
                            <div
                              key={i}
                              className="p-2 rounded-card bg-paper border border-rule flex flex-col items-center text-center"
                            >
                              <img
                                src={getChampIconUrl(item.champ)}
                                alt={item.champ}
                                className="w-10 h-10 rounded-card object-cover border border-rule"
                              />
                              <span className="text-xs font-semibold text-ink truncate max-w-full mt-1">
                                {item.champ}
                              </span>
                              <span className="sport-mono text-xs text-muted">
                                {item.count}x
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted">Belum ada data pick tercatat.</p>
                      )}
                    </div>

                    <div className="space-y-2 pt-2 sport-hair-top">
                      <span className="text-xs font-semibold text-error flex items-center gap-1">
                        <Ban className="w-3.5 h-3.5" /> Top 5 Most Banned:
                      </span>
                      {side.stats.topBans.length > 0 ? (
                        <div className="grid grid-cols-5 gap-2">
                          {side.stats.topBans.map((item, i) => (
                            <div
                              key={i}
                              className="p-2 rounded-card bg-paper border border-rule flex flex-col items-center text-center"
                            >
                              <div className="relative">
                                <img
                                  src={getChampIconUrl(item.champ)}
                                  alt={item.champ}
                                  className="w-10 h-10 rounded-card object-cover grayscale opacity-75"
                                />
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <div className="w-full h-0.5 bg-error rotate-45" />
                                </div>
                              </div>
                              <span className="text-xs font-medium text-ink-2 truncate max-w-full mt-1">
                                {item.champ}
                              </span>
                              <span className="sport-mono text-xs text-error">
                                {item.count}x
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted">Belum ada data ban tercatat.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-card bg-paper-2 border border-rule flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink-2">
                  Hasil analisis pick & ban di atas dapat disimpan ke penyimpanan lokal browser.
                </span>
                <button
                  type="button"
                  onClick={handleSaveToOffline}
                  className="sport-btn-volt px-3 py-1.5 text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savedSuccess ? 'Tersimpan!' : 'Simpan Analisis'}</span>
                </button>
              </div>
            </div>
          )}

          {/* VIEW 3: HEAD-TO-HEAD MATCH HISTORY */}
          {activeTab === 'H2H' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-muted px-1">
                <span>Riwayat Pertemuan Langsung</span>
                <span className="sport-mono">{h2hData.totalMatches} Pertandingan</span>
              </div>

              {h2hData.matchHistory.length > 0 ? (
                <div className="sport-bar-top sport-hair-bottom divide-y divide-rule">
                  {h2hData.matchHistory.map((m, idx) => (
                    <div
                      key={idx}
                      className="py-3 px-2 flex items-center justify-between gap-3 text-xs hover:bg-paper-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-semibold text-muted shrink-0">
                          {m.league || 'Tournament'}
                        </span>
                        <span className="font-semibold text-ink truncate">
                          {m.team1?.name} vs {m.team2?.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="sport-mono font-semibold text-ink text-sm">
                          {m.team1_score ?? m.score_team1 ?? 0} - {m.team2_score ?? m.score_team2 ?? 0}
                        </span>
                        <span className="sport-mono text-xs text-muted">
                          {m.match_date ? new Date(m.match_date).toLocaleDateString() : '2026'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-card bg-paper-2 border border-rule text-center text-muted text-xs">
                  Belum ada riwayat pertemuan langsung yang tercatat antara kedua tim ini dalam arsip.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sport-bar-top bg-paper-2 flex items-center justify-between text-xs text-muted shrink-0">
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-ink" />
            <span>Cache match, roster, draft & pick-ban aktif</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="sport-btn-outline px-4 py-1.5 text-xs cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}

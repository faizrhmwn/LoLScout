import React, { useState, useEffect, useMemo } from 'react'
import {
  X,
  Swords,
  Trophy,
  History,
  Bookmark,
  Sparkles,
  ArrowRightLeft,
  Shield,
  Save,
  CheckCircle,
  Database,
  Flame,
  Ban,
  UserCheck,
  ChevronDown
} from 'lucide-react'
import { api } from '../services/api'
import { offlineStorage } from '../services/offlineStorage'
import TeamLogo from './TeamLogo'
import { getChampIconUrl } from '../utils/championIcon'

const ROLES = ['Top', 'Jungle', 'Mid', 'ADC', 'Support']

const roleIcons = {
  Top: '⚔️',
  Jungle: '🌿',
  Mid: '✨',
  ADC: '🏹',
  Support: '🛡️'
}

function PlayerPhoto({ ign, photoUrl }) {
  const [hasError, setHasError] = useState(false)
  const initials = (ign || '??').substring(0, 2).toUpperCase()

  if (!photoUrl || hasError) {
    return (
      <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-slate-300 shrink-0 select-none">
        {initials}
      </div>
    )
  }

  return (
    <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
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
  const [activeTab, setActiveTab] = useState('ROSTER') // 'ROSTER' | 'PICKBAN' | 'H2H'

  // Load teams and matches list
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

        // If no initial team ids, default to top 2 teams (e.g. T1 & GEN, or BLG & GEN)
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
        // Check offline last analysis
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

  // Fetch full details (with rosters) whenever team1Id or team2Id changes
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

  // Head-to-Head calculations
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
      
      // Field name from API: team1_score / team2_score (not score_team1 / score_team2)
      const score1 = Number(m.team1_score ?? m.score_team1 ?? 0)
      const score2 = Number(m.team2_score ?? m.score_team2 ?? 0)

      if (score1 > score2) {
        // team1 side won
        if (isT1Team1) t1Wins++
        else t2Wins++
      } else if (score2 > score1) {
        // team2 side won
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

  // Champion Pick & Ban calculation for Team 1 and Team 2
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

          picks.forEach(p => {
            if (p) pickCounts[p] = (pickCounts[p] || 0) + 1
          })
          bans.forEach(b => {
            if (b) banCounts[b] = (banCounts[b] || 0) + 1
          })
        })
      })

      // Convert to sorted arrays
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

  // Compute REAL team winrates from actual match history (wins / total finished matches)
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

        // Only count finished matches with valid scores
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

  // Handle Save to Local Storage for offline review
  const handleSaveToOffline = () => {
    if (!team1Detail || !team2Detail) return

    const analysisPayload = {
      team1: team1Detail,
      team2: team2Detail,
      h2h: h2hData,
      pickBan: pickBanStats,
      savedAt: new Date().toISOString()
    }

    offlineStorage.saveLastComparison(analysisPayload)
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 3000)
  }

  // Swap teams button
  const handleSwap = () => {
    const tempId = team1Id
    setTeam1Id(team2Id)
    setTeam2Id(tempId)
  }

  // Load last offline comparison
  const handleLoadLastOffline = () => {
    const last = offlineStorage.getLastComparison()
    if (!last) return
    setTeam1Detail(last.team1)
    setTeam2Detail(last.team2)
    setIsLoadedFromOffline(true)
  }

  if (!isOpen) return null

  const roster1 = (team1Detail?.roster || []).slice(0, 5)
  const roster2 = (team2Detail?.roster || []).slice(0, 5)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="bg-[#0f172a] border border-[#1e293b] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#1e293b] bg-[#111827] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Team Head-to-Head & Pick-Ban Analyzer
              </h2>
              <p className="text-xs text-slate-400">
                Perbandingan roster per posisi, rekor pertemuan langsung, dan meta pick/ban
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveToOffline}
              title="Simpan Hasil Analisis ke Penyimpanan Lokal (Bisa Dibuka Offline)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {savedSuccess ? 'Tersimpan Offline!' : 'Simpan ke Lokal'}
              </span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Team Selectors & VS Header */}
          <div className="p-4 rounded-2xl bg-[#0b0f17] border border-[#1e293b] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
              {/* Selector Team 1 */}
              <div className="sm:col-span-5 space-y-1.5">
                <label className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider block">
                  Tim 1 (Sisi Kiri / Blue Side)
                </label>
                <select
                  value={team1Id}
                  onChange={e => setTeam1Id(e.target.value)}
                  className="w-full bg-[#1e293b] border border-slate-700 text-white text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-blue-500 transition"
                >
                  <option value="">-- Pilih Tim 1 --</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.region}] {t.name} ({t.short_name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Swap Button */}
              <div className="sm:col-span-1 flex justify-center py-1">
                <button
                  onClick={handleSwap}
                  title="Tukar Posisi Tim"
                  className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-amber-400 flex items-center justify-center transition cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Selector Team 2 */}
              <div className="sm:col-span-5 space-y-1.5">
                <label className="text-[11px] font-semibold text-red-400 uppercase tracking-wider block">
                  Tim 2 (Sisi Kanan / Red Side)
                </label>
                <select
                  value={team2Id}
                  onChange={e => setTeam2Id(e.target.value)}
                  className="w-full bg-[#1e293b] border border-slate-700 text-white text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-red-500 transition"
                >
                  <option value="">-- Pilih Tim 2 --</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.region}] {t.name} ({t.short_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Offline Saved Banner if active */}
            {isLoadedFromOffline && (
              <div className="flex items-center justify-between text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 p-2.5 rounded-xl">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  Analisis dimuat dari data offline yang tersimpan sebelumnya.
                </span>
                <span className="text-[10px] text-amber-400/80">Mode Luring</span>
              </div>
            )}

            {/* Team Clash Banner */}
            {team1Detail && team2Detail && (
              <div className="flex items-center justify-between pt-3 border-t border-[#1e293b]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 p-1.5 rounded-xl bg-[#1e293b] border border-slate-700 flex items-center justify-center shrink-0">
                    <TeamLogo
                      src={team1Detail.logo_url}
                      alt={team1Detail.name}
                      shortName={team1Detail.short_name}
                      region={team1Detail.region}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">{team1Detail.name}</h3>
                    <span className="text-[11px] text-blue-400 font-semibold">{team1Detail.region} &bull; Rank #{team1Detail.standing_summer || 1}</span>
                  </div>
                </div>

                {/* Score Clash */}
                <div className="text-center px-4">
                  <div className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">
                    HEAD-TO-HEAD
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-amber-400 mt-0.5">
                    {h2hData.t1Wins} <span className="text-slate-600">-</span> {h2hData.t2Wins}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {h2hData.totalMatches > 0
                      ? `${h2hData.totalMatches} Pertemuan Tercatat`
                      : 'Pertemuan Pertama Musim Ini'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-right">
                  <div>
                    <h3 className="font-bold text-white text-sm">{team2Detail.name}</h3>
                    <span className="text-[11px] text-red-400 font-semibold">{team2Detail.region} &bull; Rank #{team2Detail.standing_summer || 1}</span>
                  </div>
                  <div className="w-12 h-12 p-1.5 rounded-xl bg-[#1e293b] border border-slate-700 flex items-center justify-center shrink-0">
                    <TeamLogo
                      src={team2Detail.logo_url}
                      alt={team2Detail.name}
                      shortName={team2Detail.short_name}
                      region={team2Detail.region}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Tabs for Comparison Views */}
          <div className="flex items-center gap-2 border-b border-[#1e293b] pb-2">
            <button
              onClick={() => setActiveTab('ROSTER')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'ROSTER'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Perbandingan Roster & Winrate
            </button>
            <button
              onClick={() => setActiveTab('PICKBAN')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'PICKBAN'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Analisis Pick & Ban Champions
            </button>
            <button
              onClick={() => setActiveTab('H2H')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'H2H'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Riwayat Pertemuan ({h2hData.totalMatches})
            </button>
          </div>

          {/* VIEW 1: ROSTER & WINRATE COMPARISON */}
          {activeTab === 'ROSTER' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>Roster 5 Posisi Utama Musim 2026</span>
                <span>Foto Pemain &bull; IGN &bull; Tim Winrate (data real)</span>
              </div>

              <div className="space-y-2">
                {ROLES.map((roleName, idx) => {
                  const p1 = roster1[idx]
                  const p2 = roster2[idx]
                  const wr1 = teamWinrates.team1
                  const wr2 = teamWinrates.team2

                  return (
                    <div
                      key={roleName}
                      className="p-3 rounded-2xl bg-[#0b0f17] border border-[#1e293b] grid grid-cols-1 sm:grid-cols-11 gap-3 items-center hover:border-slate-700 transition"
                    >
                      {/* Player 1 */}
                      <div className="sm:col-span-5 flex items-center gap-3">
                        <PlayerPhoto ign={p1?.ign} photoUrl={p1?.photo_url} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm truncate">
                              {p1?.ign || 'Unknown'}
                            </span>
                            {p1?.nationality && (
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                                {p1.nationality}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">{p1?.name || '-'}</p>
                          <div className="flex items-center gap-2 mt-1">
                            {wr1 ? (
                              <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                                Tim WR: {wr1.rate}% ({wr1.wins}W/{wr1.total - wr1.wins}L)
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">Data WR tidak tersedia</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Role Badge in Center */}
                      <div className="sm:col-span-1 flex flex-col items-center justify-center py-1">
                        <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sm shadow-inner">
                          {roleIcons[roleName]}
                        </div>
                        <span className="text-[10px] font-extrabold text-slate-400 mt-1 uppercase">
                          {roleName}
                        </span>
                      </div>

                      {/* Player 2 */}
                      <div className="sm:col-span-5 flex items-center justify-end gap-3 text-right">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-end gap-2">
                            {p2?.nationality && (
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                                {p2.nationality}
                              </span>
                            )}
                            <span className="font-bold text-white text-sm truncate">
                              {p2?.ign || 'Unknown'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">{p2?.name || '-'}</p>
                          <div className="flex items-center justify-end gap-2 mt-1">
                            {wr2 ? (
                              <span className="text-[10px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                                Tim WR: {wr2.rate}% ({wr2.wins}W/{wr2.total - wr2.wins}L)
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">Data WR tidak tersedia</span>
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
                {/* Team 1 Pick & Ban */}
                <div className="p-4 rounded-2xl bg-[#0b0f17] border border-blue-500/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1e293b] pb-2.5">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-blue-400" />
                      <h4 className="font-bold text-white text-sm">
                        {team1Detail?.short_name || 'Tim 1'} - Champions Favorit
                      </h4>
                    </div>
                    <span className="text-[10px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded font-semibold">
                      Analisis Riwayat Match
                    </span>
                  </div>

                  {/* Most Picked */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                      Top 5 Most Picked Champions:
                    </span>
                    {pickBanStats.team1.topPicks.length > 0 ? (
                      <div className="grid grid-cols-5 gap-2">
                        {pickBanStats.team1.topPicks.map((item, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-xl bg-slate-900 border border-blue-500/30 flex flex-col items-center text-center group"
                          >
                            <img
                              src={getChampIconUrl(item.champ)}
                              alt={item.champ}
                              className="w-10 h-10 rounded-lg object-cover border border-blue-400/40"
                            />
                            <span className="text-[10px] font-bold text-white truncate max-w-full mt-1">
                              {item.champ}
                            </span>
                            <span className="text-[9px] text-blue-400 font-semibold">
                              {item.count}x Pick
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Belum ada data pick tercatat.</p>
                    )}
                  </div>

                  {/* Most Banned */}
                  <div className="space-y-2 pt-2 border-t border-[#1e293b]">
                    <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider block flex items-center gap-1">
                      <Ban className="w-3.5 h-3.5" /> Top 5 Most Banned:
                    </span>
                    {pickBanStats.team1.topBans.length > 0 ? (
                      <div className="grid grid-cols-5 gap-2">
                        {pickBanStats.team1.topBans.map((item, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-xl bg-slate-900 border border-red-500/20 flex flex-col items-center text-center"
                          >
                            <div className="relative">
                              <img
                                src={getChampIconUrl(item.champ)}
                                alt={item.champ}
                                className="w-10 h-10 rounded-lg object-cover grayscale opacity-80"
                              />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-full h-0.5 bg-red-500 rotate-45"></div>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-slate-300 truncate max-w-full mt-1">
                              {item.champ}
                            </span>
                            <span className="text-[9px] text-red-400 font-semibold">
                              {item.count}x Ban
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Belum ada data ban tercatat.</p>
                    )}
                  </div>
                </div>

                {/* Team 2 Pick & Ban */}
                <div className="p-4 rounded-2xl bg-[#0b0f17] border border-red-500/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1e293b] pb-2.5">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-red-400" />
                      <h4 className="font-bold text-white text-sm">
                        {team2Detail?.short_name || 'Tim 2'} - Champions Favorit
                      </h4>
                    </div>
                    <span className="text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded font-semibold">
                      Analisis Riwayat Match
                    </span>
                  </div>

                  {/* Most Picked */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                      Top 5 Most Picked Champions:
                    </span>
                    {pickBanStats.team2.topPicks.length > 0 ? (
                      <div className="grid grid-cols-5 gap-2">
                        {pickBanStats.team2.topPicks.map((item, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-xl bg-slate-900 border border-red-500/30 flex flex-col items-center text-center"
                          >
                            <img
                              src={getChampIconUrl(item.champ)}
                              alt={item.champ}
                              className="w-10 h-10 rounded-lg object-cover border border-red-400/40"
                            />
                            <span className="text-[10px] font-bold text-white truncate max-w-full mt-1">
                              {item.champ}
                            </span>
                            <span className="text-[9px] text-red-400 font-semibold">
                              {item.count}x Pick
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Belum ada data pick tercatat.</p>
                    )}
                  </div>

                  {/* Most Banned */}
                  <div className="space-y-2 pt-2 border-t border-[#1e293b]">
                    <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider block flex items-center gap-1">
                      <Ban className="w-3.5 h-3.5" /> Top 5 Most Banned:
                    </span>
                    {pickBanStats.team2.topBans.length > 0 ? (
                      <div className="grid grid-cols-5 gap-2">
                        {pickBanStats.team2.topBans.map((item, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-xl bg-slate-900 border border-red-500/20 flex flex-col items-center text-center"
                          >
                            <div className="relative">
                              <img
                                src={getChampIconUrl(item.champ)}
                                alt={item.champ}
                                className="w-10 h-10 rounded-lg object-cover grayscale opacity-80"
                              />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-full h-0.5 bg-red-500 rotate-45"></div>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-slate-300 truncate max-w-full mt-1">
                              {item.champ}
                            </span>
                            <span className="text-[9px] text-red-400 font-semibold">
                              {item.count}x Ban
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Belum ada data ban tercatat.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Save Offline Prompt */}
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-300">
                  Hasil analisis pick & ban di atas dapat disimpan ke penyimpanan lokal browser.
                </span>
                <button
                  onClick={handleSaveToOffline}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition flex items-center gap-1.5 shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savedSuccess ? 'Tersimpan!' : 'Simpan Analisis ke Lokal'}
                </button>
              </div>
            </div>
          )}

          {/* VIEW 3: HEAD-TO-HEAD MATCH HISTORY */}
          {activeTab === 'H2H' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>Riwayat Pertemuan Langsung Kedua Tim</span>
                <span>{h2hData.totalMatches} Pertandingan Tercatat</span>
              </div>

              {h2hData.matchHistory.length > 0 ? (
                <div className="space-y-2">
                  {h2hData.matchHistory.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[#0b0f17] border border-[#1e293b] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-400 text-[11px]">
                          {m.league || 'TOURNAMENT'}
                        </span>
                        <span className="font-bold text-white">
                          {m.team1?.name} vs {m.team2?.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-black text-amber-400 text-sm">
                          {m.team1_score ?? m.score_team1 ?? 0} - {m.team2_score ?? m.score_team2 ?? 0}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {m.match_date ? new Date(m.match_date).toLocaleDateString() : '2026'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-[#0b0f17] border border-[#1e293b] text-center text-slate-400 text-xs">
                  Belum ada riwayat pertemuan langsung yang tercatat antara kedua tim ini dalam arsip.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-[#1e293b] bg-[#111827] flex items-center justify-between text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>Penyimpanan Lokal: Cache match, roster, draft & pick-ban aktif</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}

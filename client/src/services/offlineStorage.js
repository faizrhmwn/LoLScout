// LoLScout Local Offline Storage Manager
// Caches matches, drafts, pick/bans, rosters, and analysis results for offline availability

const PREFIX = 'lolscout_cache_'

export const offlineStorage = {
  // Generic helper methods
  set(key, data) {
    try {
      localStorage.setItem(`${PREFIX}${key}`, JSON.stringify({
        timestamp: Date.now(),
        data
      }))
    } catch (e) {
      console.warn('offlineStorage.set quota error or disabled:', e)
    }
  },

  get(key) {
    try {
      const item = localStorage.getItem(`${PREFIX}${key}`)
      if (!item) return null
      const parsed = JSON.parse(item)
      return parsed.data ?? parsed
    } catch (e) {
      console.warn('offlineStorage.get error:', e)
      return null
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(`${PREFIX}${key}`)
    } catch (e) {
      console.warn('offlineStorage.remove error:', e)
    }
  },

  // MATCHES
  saveMatches(matches, queryKey = 'all') {
    if (!Array.isArray(matches) || matches.length === 0) return
    this.set(`matches_${queryKey.toLowerCase()}`, matches)
    // Also store into master matches map so individual matches can be retrieved
    const master = this.get('master_matches') || {}
    matches.forEach(m => {
      if (m?.id) master[m.id] = m
    })
    this.set('master_matches', master)
  },

  getMatches(queryKey = 'all') {
    const list = this.get(`matches_${queryKey.toLowerCase()}`)
    if (list && Array.isArray(list) && list.length > 0) return list
    // Fallback to all master matches if query matches not found
    const master = this.get('master_matches')
    if (master) return Object.values(master)
    return null
  },

  // MATCH DETAIL (with draft, pick/ban, games, rosters, and stats)
  saveMatchDetail(id, detail) {
    if (!id || !detail) return
    this.set(`match_detail_${id}`, detail)
  },

  getMatchDetail(id) {
    if (!id) return null
    return this.get(`match_detail_${id}`)
  },

  // TEAMS
  saveTeams(teams, region = 'all') {
    if (!Array.isArray(teams) || teams.length === 0) return
    this.set(`teams_${region.toLowerCase()}`, teams)
    const masterTeams = this.get('master_teams') || {}
    teams.forEach(t => {
      if (t?.id) masterTeams[t.id] = t
    })
    this.set('master_teams', masterTeams)
  },

  getTeams(region = 'all') {
    const list = this.get(`teams_${region.toLowerCase()}`)
    if (list && Array.isArray(list) && list.length > 0) return list
    const master = this.get('master_teams')
    if (master) return Object.values(master)
    return null
  },

  // TEAM DETAIL
  saveTeamDetail(id, detail) {
    if (!id || !detail) return
    this.set(`team_detail_${id}`, detail)
  },

  getTeamDetail(id) {
    if (!id) return null
    return this.get(`team_detail_${id}`)
  },

  // FAVORITES
  saveFavorites(userId, favorites) {
    if (!userId) return
    this.set(`favorites_${userId}`, favorites || [])
  },

  getFavorites(userId) {
    if (!userId) return null
    return this.get(`favorites_${userId}`)
  },

  // LAST COMPARISON & PICK/BAN ANALYSIS
  saveLastComparison(analysis) {
    if (!analysis) return
    this.set('last_comparison_analysis', {
      ...analysis,
      savedAt: new Date().toISOString()
    })
  },

  getLastComparison() {
    return this.get('last_comparison_analysis')
  },

  // STORAGE STATS & MANAGEMENT
  getStats() {
    try {
      const masterMatches = this.get('master_matches') || {}
      const masterTeams = this.get('master_teams') || {}
      const lastAnalysis = this.getLastComparison()
      
      let matchDetailCount = 0
      let teamDetailCount = 0
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith(`${PREFIX}match_detail_`)) matchDetailCount++
        if (k && k.startsWith(`${PREFIX}team_detail_`)) teamDetailCount++
      }

      return {
        matchCount: Object.keys(masterMatches).length,
        teamCount: Object.keys(masterTeams).length,
        matchDetailCount,
        teamDetailCount,
        hasLastAnalysis: !!lastAnalysis,
        lastAnalysisDate: lastAnalysis?.savedAt || null,
        lastComparisonTeams: lastAnalysis ? `${lastAnalysis.team1?.name} vs ${lastAnalysis.team2?.name}` : null
      }
    } catch {
      return { matchCount: 0, teamCount: 0, matchDetailCount: 0, teamDetailCount: 0, hasLastAnalysis: false }
    }
  },

  clearAll() {
    try {
      const keysToRemove = []
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith(PREFIX)) {
          keysToRemove.push(k)
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k))
    } catch (e) {
      console.warn('Error clearing offline storage:', e)
    }
  }
}

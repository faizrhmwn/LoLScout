import { offlineStorage } from './offlineStorage'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

export const api = {
  // TEAMS
  async getTeams(region = 'All') {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine
    const queryRegion = region && region !== 'All' ? region : 'all'

    if (isOffline) {
      const cached = offlineStorage.getTeams(queryRegion)
      if (cached) return cached
    }

    try {
      const url = region && region !== 'All' ? `${API_BASE}/teams?region=${region}` : `${API_BASE}/teams`
      const res = await fetch(url)
      if (!res.ok) throw new Error('Failed to fetch teams')
      const data = await res.json()
      // Cache to local storage
      offlineStorage.saveTeams(data, queryRegion)
      return data
    } catch (err) {
      console.warn('Network failed for getTeams, attempting offline cache:', err)
      const cached = offlineStorage.getTeams(queryRegion)
      if (cached) return cached
      throw err
    }
  },

  async getTeamDetail(id) {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine

    if (isOffline) {
      const cached = offlineStorage.getTeamDetail(id)
      if (cached) return cached
    }

    try {
      const res = await fetch(`${API_BASE}/teams/${id}`)
      if (!res.ok) throw new Error('Failed to fetch team details')
      const data = await res.json()
      offlineStorage.saveTeamDetail(id, data)
      return data
    } catch (err) {
      console.warn('Network failed for getTeamDetail, attempting offline cache:', err)
      const cached = offlineStorage.getTeamDetail(id)
      if (cached) return cached
      throw err
    }
  },

  // MATCHES
  async getMatches(status = 'All', league = 'All') {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine
    const cacheKey = `${status}_${league}`

    if (isOffline) {
      const cached = offlineStorage.getMatches(cacheKey)
      if (cached) return cached
    }

    try {
      const params = new URLSearchParams()
      if (status && status !== 'All') params.append('status', status)
      if (league && league !== 'All') params.append('league', league)
      const queryString = params.toString()
      const url = queryString ? `${API_BASE}/matches?${queryString}` : `${API_BASE}/matches`
      const res = await fetch(url)
      if (!res.ok) throw new Error('Failed to fetch matches')
      const data = await res.json()
      offlineStorage.saveMatches(data, cacheKey)
      return data
    } catch (err) {
      console.warn('Network failed for getMatches, attempting offline cache:', err)
      const cached = offlineStorage.getMatches(cacheKey)
      if (cached) return cached
      throw err
    }
  },

  async getMatchDetail(id) {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine

    if (isOffline) {
      const cached = offlineStorage.getMatchDetail(id)
      if (cached) return cached
    }

    try {
      const res = await fetch(`${API_BASE}/matches/${id}`)
      if (!res.ok) throw new Error('Failed to fetch match details')
      const data = await res.json()
      offlineStorage.saveMatchDetail(id, data)
      return data
    } catch (err) {
      console.warn('Network failed for getMatchDetail, attempting offline cache:', err)
      const cached = offlineStorage.getMatchDetail(id)
      if (cached) return cached
      throw err
    }
  },

  // FAVORITES
  async getFavorites(userId = 'guest') {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine

    if (isOffline) {
      const cached = offlineStorage.getFavorites(userId)
      if (cached) return cached
    }

    try {
      const res = await fetch(`${API_BASE}/favorites?user_id=${userId}`)
      if (!res.ok) throw new Error('Failed to fetch favorites')
      const data = await res.json()
      offlineStorage.saveFavorites(userId, data)
      return data
    } catch (err) {
      console.warn('Network failed for getFavorites, attempting offline cache:', err)
      const cached = offlineStorage.getFavorites(userId)
      if (cached) return cached
      throw err
    }
  },

  async addFavorite(teamId, notes = '', userId = 'guest') {
    const res = await fetch(`${API_BASE}/favorites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team_id: teamId, notes, user_id: userId })
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || 'Failed to add favorite')
    }
    const data = await res.json()
    // Invalidate/refresh cached favorites for this user
    try {
      const current = offlineStorage.getFavorites(userId) || []
      offlineStorage.saveFavorites(userId, [...current, data])
    } catch {}
    return data
  },

  async updateFavorite(id, notes) {
    const res = await fetch(`${API_BASE}/favorites/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes })
    })
    if (!res.ok) throw new Error('Failed to update favorite')
    return res.json()
  },

  async removeFavorite(id) {
    const res = await fetch(`${API_BASE}/favorites/${id}`, {
      method: 'DELETE'
    })
    if (!res.ok) throw new Error('Failed to remove favorite')
    return res.json()
  },

  // SYNC FAVORITE TEAMS FOR OFFLINE
  // Pre-caches favorite teams, rosters, and their related matches to local storage
  async syncFavoritesOffline(userId, onProgress) {
    if (!userId) throw new Error('Please sign in to sync favorite teams.')
    
    // 1. Fetch favorites
    if (onProgress) onProgress({ step: 'favorites', message: 'Fetching favorite teams...' })
    const favs = await this.getFavorites(userId)
    if (!favs || favs.length === 0) {
      return { teamsCount: 0, matchesCount: 0, message: 'No favorite teams to sync.' }
    }

    // 2. Fetch all matches once to find matches for these teams
    if (onProgress) onProgress({ step: 'matches', message: 'Fetching tournament match archives...' })
    const allMatches = await this.getMatches('All', 'All')

    const favoriteTeamIds = new Set(favs.map(f => f.team?.id || f.team_id).filter(Boolean))
    const favoriteTeamNames = new Set(favs.map(f => f.team?.name).filter(Boolean))

    // 3. Cache each team detail & roster
    let syncedTeams = 0
    for (const teamId of favoriteTeamIds) {
      try {
        if (onProgress) onProgress({ 
          step: 'teams', 
          message: `Caching team profile ${syncedTeams + 1}/${favoriteTeamIds.size}...` 
        })
        await this.getTeamDetail(teamId)
        syncedTeams++
      } catch (e) {
        console.warn('Failed to sync team detail for:', teamId, e)
      }
    }

    // 4. Filter matches containing favorite teams
    const relevantMatches = (allMatches || []).filter(m => {
      const t1Id = m.team1?.id || m.team1_id
      const t2Id = m.team2?.id || m.team2_id
      const t1Name = m.team1?.name
      const t2Name = m.team2?.name
      return favoriteTeamIds.has(t1Id) || favoriteTeamIds.has(t2Id) ||
             favoriteTeamNames.has(t1Name) || favoriteTeamNames.has(t2Name)
    })

    // 5. Cache relevant matches and their details (drafts & pick/bans)
    let syncedMatches = 0
    for (const m of relevantMatches) {
      try {
        if (m.id) {
          if (onProgress) onProgress({
            step: 'details',
            message: `Caching match drafts & stats (${syncedMatches + 1}/${relevantMatches.length})...`
          })
          await this.getMatchDetail(m.id)
          syncedMatches++
        }
      } catch (e) {
        console.warn('Failed to sync match detail for:', m.id, e)
      }
    }

    // Save synced matches to local storage
    offlineStorage.saveMatches(relevantMatches, 'favorites_offline')

    return {
      teamsCount: syncedTeams,
      matchesCount: syncedMatches,
      message: `Successfully saved ${syncedTeams} teams and ${syncedMatches} matches offline.`
    }
  }
}

export type ProgressRow = {
  games_played: number
  losses: number
  has_won: boolean
}

export type ProfileStats = {
  played: number
  won: number
  lost: number
  winRate: number
}

export function calculateStats(rows: ProgressRow[]): ProfileStats {
  const played = rows.reduce((sum, row) => sum + row.games_played, 0)
  const lost = rows.reduce((sum, row) => sum + row.losses, 0)
  // A challenge counts as one win no matter how many times it was won.
  const won = rows.filter((row) => row.has_won).length
  const winRate = played > 0 ? Math.min(100, Math.round((won / played) * 100)) : 0
  return { played, won, lost, winRate }
}

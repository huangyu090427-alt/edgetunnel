// Store one last rating per participant per week. Only aggregates leave the server.
import { clockCN } from '../rules40.mjs'
export function logRatings(s, t, players) {
  const week = clockCN(t).weekId,
    history = (s.ladderHistory ??= {})
  const v = (history[week] ??= { games: 0, delta: 0, ratings: {} })
  v.games++
  for (const { n, rating, previous } of players) {
    v.delta += rating - previous
    v.ratings[n] = rating
  }
  for (const key of Object.keys(history).sort().slice(0, -8)) delete history[key]
}
export function ladderReport(s) {
  return Object.entries(s.ladderHistory || {})
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([week, v]) => {
      const values = Object.values(v.ratings).sort((a, b) => a - b),
        n = values.length
      return {
        week,
        games: v.games,
        players: n,
        delta: v.delta,
        median: (values[(n - 1) >> 1] + values[n >> 1]) / 2,
        bins: [0, 900, 1000, 1100, 1200].map(
          (k, i, list) => values.filter((v) => v >= k && v < (list[i + 1] ?? Infinity)).length,
        ),
      }
    })
}

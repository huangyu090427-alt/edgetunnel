globalThis.Season = (() => {
  const tiers = [0, 950, 1050, 1150, 1250, 1350, 1450],
    names = ['青铜', '白银', '黄金', '铂金', '钻石', '大师', '王者'],
    steps = [3, 8, 14, 20]
  const index = (v) => tiers.reduce((r, t, i) => (v >= t ? i : r), 0),
    title = (v) => names[index(v)] + (v >= 1450 ? ' ★' + (1 + Math.floor((v - 1450) / 50)) : '')
  function rollover(x, q, u, w) {
    if (x.term === w) return
    if (x.term == null) {
      const old = x.claims || []
      x.preWeek = { season: x.season, rating: x.rating, claims: [...old], id: x.seasonID }
      x.season = Math.min(28, x.season || 0)
      x.claims = steps.filter((k, i) => old.includes([5, 15, 30, 50][i]))
    } else {
      const dust = x.games ? 2 + index(x.rating) : 0
      if (dust) {
        q.dust += dust
        u.mail.unshift(x.term + ' · ' + title(x.rating) + ' 周清奖励 星尘 +' + dust)
      }
      x.seasonLog = [
        { week: x.term, games: x.games, rating: x.rating, rounds: x.season, claims: x.claims, dust },
        ...(x.seasonLog || []),
      ].slice(0, 16)
      x.season = 0
      x.rating = 1000
      x.chain = 0
      x.claims = []
    }
    x.term = w
    x.games = 0
  }
  const badges = [10, 30, 60],
    medal = (i) => ['无', '竞赛之王 Ⅰ · 青铜', '竞赛之王 Ⅱ · 白银', '竞赛之王 Ⅲ · 钻石'][i]
  Voyage.register({
    actions: ['medal'],
    run({ x, d, require }) {
      require([0, 1, 2, 3].includes(d.i) && (!d.i || x.best >= badges[d.i - 1]), '尚未解锁这枚勋章')
      x.medal = d.i
      return d.i ? '佩戴 ' + medal(d.i) : '已收起勋章'
    },
    profile: (x, p) => ({
      knowledge: Math.min(500, Math.floor(Math.sqrt(80 * (p.side[0].xp + p.side[1].xp)))),
      medal: x.medal || 0,
    }),
  })
  return { index, title, steps, rollover, badges, medal }
})()

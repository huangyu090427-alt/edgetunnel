import { randomInt } from 'node:crypto'
export function alchemy(s, p, week, d, receive, t) {
  const { furnaces, featured, forgeScore } = ShuRules
  // Existing competitions keep their rules until the next Beijing Monday.
  const legacy = s.alpha4Week === week || Object.values(s.players).some(v =>
    v.forge?.week === week && v.forge.top?.length && v.forge.rule !== 'R4')
  if (d) {
    const { i, slot, family } = d,
      recipe = furnaces[i]
    if (
      !Number.isInteger(i) ||
      !recipe ||
      !['冠', '衣', '履', '佩'].includes(slot) ||
      !['星', '匠', '商'].includes(family)
    )
      throw Error('请选择炉、系列和部位')
    if (p.dust < recipe.cost) throw Error('星尘不足')
    p.dust -= recipe.cost
    const ok = randomInt(100) < recipe.chance,
      grade = ok ? recipe.win : recipe.fail
    const out = receive(p, [grade, family, slot].join('·'), t, recipe.cost)
    if (p.forge?.week !== week) p.forge = { week, top: [] }
    if (legacy) s.alpha4Week = week
    p.forge.rule = legacy ? 'A4' : 'R4'
    const score = forgeScore(week, i, ok, legacy)
    p.forge.top = [...p.forge.top, score].sort((a, b) => b - a).slice(0, 5)
    return (p.forge.last = { ...out, ok, i, week, net: recipe.cost - out.dust, score })
  }
  const rows = Object.entries(s.players)
    .filter(([, v]) => v.forge?.week === week)
    .map(([k, v]) => ({ n: Number(k.slice(1)), score: v.forge.top.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.score - a.score)
  let rank = 1
  rows.forEach((r, i) => {
    if (i && rows[i - 1].score !== r.score) rank = i + 1
    r.rank = rank
  })
  return {
    legacy, featured: featured(week,legacy),
    rows,
    last: p.forge?.week === week ? p.forge.last : undefined,
    top: p.forge?.week === week ? p.forge.top : [],
  }
}

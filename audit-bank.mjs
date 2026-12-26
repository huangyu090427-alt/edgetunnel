// Structure checks can be reproduced without sending the school bank anywhere.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const { bank, levels } = JSON.parse(readFileSync('bank35.json', 'utf8'))
const browser = readFileSync('public/index.html', 'utf8')
assert.equal(bank.length, 400)
assert.equal(new Set(bank.map((q) => q.q.trim())).size, 400)
assert.equal(levels.length, 24)
assert.equal(
  levels.reduce((s, q) => s + q.rows.length, 0),
  192,
)
const tags = [
  '早期国家与考古证据',
  '南朝思想交融',
  '唐代地方行政',
  '北宋官制与监察',
  '明代心学',
  '洋务企业制度',
  '铁路权益与保路运动',
  '国民党一大',
  '战后和平与内战',
  '社会主义改造',
  '国企布局调整',
  '亚非文明交流',
  '文艺复兴与人文主义',
  '拉美独立后的经济',
  '二月革命',
  '冷战后国际格局',
]
const risks = {
  4: '参考答案侧重官僚集团内部矛盾，须与原题材料和评分口径比对',
  5: '区分陈献章主张与王守仁提出的术语',
  6: '比对表格转写',
  7: '核对原漫画、图注与人物对应',
  15: '注意俄历与公历日期换算',
}
const csv = [
  [
    '稳定编号',
    '模块',
    '导入来源（未核原件）',
    '年份',
    '卷别或参考',
    '题号',
    '考点线索（供审核）',
    '题干',
    '库内参考答案',
    '干扰项一',
    '干扰项二',
    '干扰项三',
    '库内解析',
    '结构校验',
    '复核提示',
    '史实',
    '题源',
    '广东适配',
    '答案和解析',
    '审核人',
    '批注',
  ],
]
let sources = {},
  groups = [0, 0, 0]
for (const [i, v] of bank.entries()) {
  assert.equal(v.id, '1:' + i)
  assert(v.a.length === 4 && new Set(v.a.map((a) => a.trim())).size === 4 && v.a.every((a) => a.trim()))
  assert(v.note.trim() && v.source && v.q.trim() && [0, 1, 2].includes(v.g))
  if (v.order) assert.deepEqual([...v.order].sort(), [...v.a].sort())
  // A stale inline copy would make local and server answer keys diverge.
  assert(browser.includes(JSON.stringify(v)), v.id + ' does not match browser bank')
  const s = v.source.split(' · ')[0]
  groups[v.g]++
  sources[s] = (sources[s] || 0) + 1
  const topic = tags[v.gd - 1] || v.tag || ''
  csv.push([
    v.id,
    ['中国史', '世界史', '专题史'][v.g],
    v.source,
    v.year || '',
    v.ref || '',
    v.number || v.gd || '',
    topic,
    v.q,
    ...v.a,
    v.note,
    '通过',
    risks[v.gd] || (!topic ? '补考点并核对原题' : '核对原题、表述及考点'),
    ...Array(4).fill('待审'),
    '',
    '',
  ])
}
const field = (v) => {
  let t = String(v)
  if (/^\s*[=+@-]/.test(t)) t = "'" + t
  return '"' + t.replaceAll('"', '""') + '"'
}
mkdirSync('proof', { recursive: true })
writeFileSync(
  'proof/题库审校.csv',
  '\ufeff' + csv.map((row) => row.map(field).join(',')).join('\n') + '\n',
)
console.log(
  'PASS 400 distinct stems, ID, source, notes, options, 16 fixed answer orders and browser consistency. 24 levels, 192 rows.',
)
console.log('中国史 / 世界史 / 专题史', groups, '题库标签', sources)
console.log('待审 400。未据原卷核实题源、史实、答案或广东适配。')

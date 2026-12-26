import { writeFileSync, statSync, mkdirSync } from 'node:fs'
import './public/realm.js'
import './public/campaign.js'
import './public/companions.js'
import './public/tailor.js'
import './public/heritage.js'
const s = ShuRules,
  v = Voyage
const rows = [
  '# 规则与美术索引 · Beta 1 候选版',
  '',
  '## 角色与命轨',
  '',
  '角色编号沿用存档，从 0 开始。前四人沿用角色池。后四人均可通过升级后的有效研习解锁，门槛依次为 2、4、6、8 轮。每天只有前四轮进入计数。命轨每阶增加 18 战力，仅当前出战角色的已点亮节点会在表内指定轮次触发，每个节点每天至多一次。升到六阶共需 27 通用星印。三星强化由角色特性单独计算，四星开放典礼整装。公平天梯的分数与此表无关。',
  '',
  '|角色 ID|角色|命轨|初始特性|',
  '|---|---|---|---|',
]
s.names.forEach((name, i) => rows.push([i, name, v.tracks[i], s.gifts[i]].join(' | ')))
rows.push('', '|角色|阶|节点|消耗星印|第几轮|当次奖励上限|', '|---|---|---|---|---|---|')
v.paths.forEach((path, h) =>
  path.forEach(({ r, key, name, v }, i) =>
    rows.push([s.names[h], i + 1, name, i + 2, r, key + ' × ' + v].join(' | ')),
  ),
)
rows.push(
  '',
  '## 契约灵宠',
  '',
  '每只独立四个阶段。进化分别要求经验 3 / 9 / 18，亲密 1 / 3 / 6。满亲密为 25，有效研习和每日一次摸头可获经验。成长后首轮研习触发出战宠被动，主动技能每天全队共用一次。达上限后不消耗技能次数，靠近上限按实际空间发放。展示宠不提供第二份效果。初始、云锦两种外观均沿用本体，云锦为装饰。',
  '',
  '|ID|灵宠|来源|性格|主动|单次上限|首轮被动|阶段|',
  '|---|---|---|---|---|---|---|---|',
)
Familiars.skills.forEach(([m, n, k, a, b], i) =>
  rows.push(
    [
      v.ids[i],
      s.beasts[i],
      i === 3 ? '初始' : i < 12 ? '学习 ' + (i + 1) + ' 日' : '商会 / 交易行',
      m,
      n,
      k + ' × ' + a,
      b + ' × 1',
      '幼 / 长 / 成 / 醒',
    ].join(' | '),
  ),
)
rows.push(
  '',
  '## 博物馆新展品',
  '',
  '七件均为教学插图。鉴定题为原创练习，题解和出处仍需核实。',
  '',
  '|遗址|展品|时间地点|辨析|',
  '|---|---|---|---|',
)
for (const r of Heritage.sites) rows.push([r[0], r[1], r[2], r[7]].join(' | '))
rows.push(
  '',
  '## 画布与遮挡',
  '',
  '衣橱以 800 × 1200 透明画布合成。各部件标识由角色 ID、槽位及款式序号组成。槽位 0 为整装，1 为披帛，2 为发簪，3 为腰佩。款式 0、1、2 分别指典礼、日常、行动。后三槽的 −1 表示卸下。披帛位于身后，其余两件置于整装前。整装不可卸下，解锁后四槽可跨款选择。每人有三个方案位。行商织金披风作为商系上衣衍生外观，底版沿用行动装。旧染坊沿用旧母版和兼容色。',
  '',
  '|角色 ID|角色|整装版型|发簪 X|腰佩 X / Y|未独立拆出的部位|',
  '|---|---|---|---|---|---|',
)
s.names.forEach((name, i) =>
  rows.push(
    [
      i,
      name,
      '3 款',
      [348, 344, 356, 348, 348, 347, 332, 330][i],
      [465, 340, 352, 401, 449, 452, 430, 425][i] + ' / ' + [482, 443, 430, 405, 414, 450, 446, 414][i],
      '前后发、上衣袖口、下装、鞋履、手持与手势',
    ].join(' | '),
  ),
)
rows.push(
  '',
  '发簪的 Y 为典礼 81、日常与行动 98。动作只影响饰品链条、腰佩和流苏。试装镜中「轻叩衣镜」显示人物回应。减弱动态后使用静帧。三套姿态不完全相同，不能跨装置换腕部或鞋履。缺少新部件的组合沿用整装，长裙会遮住披帛。旧沈知微红蓝典藏分区由 wardrobe.js 管理。原图内嵌的部分头饰无法独立隐藏，纯黑剪影也会保留。独立的眼、颈、肩、腕、膝和鞋底配准待补。',
  '',
  '## 新增运行资源',
  '',
  '|文件|字节|',
  '|---|---:|',
)
let sum = 0
for (const [prefix, count] of [
  ['role', 8],
  ['evo', 3],
  ['rooms', 1],
  ['shards', 1],
  ['eastland', 1],
  ['westland', 1],
])
  for (let i = 0; i < count; i++) {
    const file = 'public/' + prefix + (count === 1 ? '' : i) + '.webp'
    const size = statSync(file).size
    sum += size
    rows.push(file + ' | ' + size)
  }
rows.push('', '总计 ' + sum + ' 字节。图集为游戏内优化版本。图像是历史幻想和教学示意。旧资源另计。', '')
mkdirSync('proof', { recursive: true })
writeFileSync('proof/机制与美术索引.md', rows.join('\n'))

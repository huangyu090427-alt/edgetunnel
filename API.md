以下为早期版本记录。大厅版更新及当前限制见 REVIEW.md。

# 接口与代码索引

入口为同源 POST /api/shitu，application/json。主体包含 action、data、session 和 requestId。login 无需 session。学生登录 data 传 code 与首次入班用的 invite，教师传 code 为 TEACHER-2026 及 password。教师身份来自服务器校验，code 仅为路由标识。成功返回 ok、token、num、admin、p、cfg，后续以 token 为 session。失败检查 ok=false 及 error。

写操作应使用每次唯一的 requestId，重试原请求时复用。推荐 UUID。通用请求回执缓存 48 小时。v4 操作还在班级状态里保存去重记录。v4 结果位于 result，旧版字段保持顶层。一个学生同一时刻只保留一份当前试卷。登录码、会话和实名不可放进广播、日志或公开链接。

| 文件 | 责任 |
|---|---|
| server.mjs | HTTP 白名单、会话、SQLite 事务、钱包同步、自动结算和备份 |
| server/legacy.mjs | 从 3.5 学生页抽取的共享出题、判题、错题、官阶及庄园规则 |
| server/core.mjs | 万象阁、装备、技能、议案、权限和竞价，服务端专用 |
| server/world.mjs | 班级互动、对战、市场、职位、案件、扩展状态 |
| rules40.mjs | 北京时间、周档、人数、累进税、手续费 |
| public/index.html | 保留 3.5 学生界面并接入班级注册、双城周议和引导 |
| public/hall.js、hall.css | 4.0 面板、头像、技能、经济与治理界面 |
| public/teacher-console.html | 教师登录、班级报表、设置、玩法管理、审计 |

常用流程如下。

- register 提交 name 和 real。start 提交 req，包含 type，闯关另传 i。finish 提交 id、answers 和关卡首答 order。判题结果为 res。study 传 key、answers。act 传 op 和 v。
- board、homes、like、notes、post、recommend、adopt、remove、rooms、challenge、enter、pulse、cancel、city、build、court、decree、election 对应同名课堂功能。challenge 的 fun 为 true 表示娱乐局。公平排位通过 start 的 req.type=ranked 开始。
- v4.me 提供自己和可见班级数据。v4.draw、v4.craft、v4.use、v4.equip、v4.convert 依次用于招募、合成、使用、保存及封存件转碎片。卡名传 card，部位传 slot，装备和技能使用 gear 与 skills 数组。
- weave、recycle、sell、unsell、buy、confirm、refund 操作织锦，consign 传 item 和 price。v4.lots 获取目录，v4.bid 传 lot 和 amount。拍卖结算无客户端入口。
- v4.join、v4.leave 管理议会资格。candidate、elect、appoint、nomination、hire、finance、commerce、feePlan、agenda、motion、v4.vote、gift、respond、sign、review、dissolve 管理选举与政务。党派另用 party、join、support、vote。
- report、config、storage、v4.policy、v4.manage 和 v4.audit 只向教师开放。教学任务配置会更新当日指定关，之后在玩法管理中可单独更改。

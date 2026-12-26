# 史途 Beta 2 · 01 存储与部署

学生仍访问 WorkBuddy 原入口及同源 POST /api/shitu。教师页 /teacher-console.html。Node 24 运行单班单服务。优先在独立空库和虚构账号上配置。

## WorkBuddy 使用 PostgreSQL

1. 解压运行包，在包含 package.json 的目录执行 npm ci --omit=dev。选择 Neon 或 Supabase 的标准 PostgreSQL 直连或兼容连接池地址。需要从沙箱访问对应 TCP 端口，只有 HTTPS 不足以运行 pg 驱动。无需 Worker、D1、R2 或浏览器 SDK。
2. 通过平台私密环境变量设置 SHITU_STORAGE=postgres，DATABASE_URL 为服务商给出的 PostgreSQL URI，SHITU_SCHEMA=shitu_class01，TEACHER_PASSWORD 至少 12 字符，CLASS_KEY 至少 8 字符且不同。不要设置 DB_PATH。按平台要求设置 PORT、HOST，反代需要时用 0.0.0.0。禁止将整个目录设为静态站点。仅在获授权内嵌时设置 FRAME_ORIGIN。
3. 驱动强制 TLS 并校验证书，使用 URL 主机、端口、用户名、密码和库名，不读取查询串里的 SSL 开关。私有 CA 可设 PG_CA_PEM。使用独立数据库角色，初始化需 CREATE SCHEMA 权限。Supabase 不把 shitu_class01 加入对外 API 的 exposed schemas。一个班一个私有 schema。名称用 shitu_ 加小写字母、数字或下划线。
4. 首次空班执行 node store.mjs init 一次。迁移班级改用下文 import-sqlite，二选一。已有 schema 会拒绝创建。然后 node store.mjs check，成功后 npm start。缺失 schema 或连接失败不会创建本地替代库。显式设置 SHITU_STORAGE 可防止平台丢失连接变量后误进本地模式。
5. 先验证学生和教师权限、两人抢购、重启恢复以及学校真实延迟。日志不要包含 URL、口令、姓名或存档。若从其他服务迁移，先确认学校允许的数据存放区域。现有进程每 30 秒执行结算，可能阻止云库休眠，需核对免费计算时长。沙箱停机期间无法准时执行，重启后由既有结算规则处理。

## 迁移和恢复

- 本地模式不设 DATABASE_URL，SHITU_STORAGE=sqlite，DB_PATH 指向持久私有路径。原 SQLite 备份及升级流程见 MIGRATION.md。新旧服务不能同时接受同班写入。
- 只接收本项目 schema 6 独立 SQLite 快照。停服后在旧目录执行 node backup.mjs backup data/class.sqlite /private/base.sqlite，再在新工程配置未用过的 SHITU_SCHEMA 后执行 node store.mjs import-sqlite /private/base.sqlite。迁入账号、资产、订单、回执、流水及归档。清空登录会话。核对迁入结果和代表账号后切换。未验证 hy4 data.json，禁止直接改名导入。
- 正常运行时首个成功的北京时间每日定时事务在同库保留最近 14 份状态快照。快照不含会话和独立日志表。此机制无法覆盖整库丢失。定期执行 node store.mjs export /private/week.private.json 并将文件离机保管。包含当前状态、回执、流水和归档，不包含历史快照集。导出带 SHA-256 供损坏检测，文件含敏感数据，仅从可信来源恢复。
- 指定日期恢复先用原 schema 执行 node store.mjs export /private/day.private.json YYYY-MM-DD。仅恢复当时状态，不含旧请求回执。停服并备份当前全量后，改用全新 SHITU_SCHEMA，执行 node store.mjs restore /private/week.private.json 或对应日期文件，再 check。旧会话失效，用户重新登录。避免重发旧请求。迁移和恢复都拒绝覆盖已有 schema。若导入后核对失败，禁止切换，保留原库排查。
- 切换后未发生写入可直接回到旧实例。已有新交易须先对账，禁止直接覆盖。云库异常时不报成功，遇到提交结果不明的情况使用原 requestId 重试受保护操作。
- PostgreSQL 私有表 control 负责班级锁、版本和共用状态。accounts、wallets、inventory、orders、auctions、sessions 按记录分开。wallets.body 为非负整数余额。journal 是钱包净变化，receipts 去重保留两天，archive 和 journal 定时清理 90 天以前记录。其余复杂业务数据保留 JSON。不得手工改表绕过 control 版本。连接池、索引和日志空间不计入教师端逻辑存档大小。

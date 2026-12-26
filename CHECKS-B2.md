# 史途 B2-0 / B2-1 自检
基于 beta1-rc1 7411b65，分支 beta2/storage。Node 24.22.3，只用本地虚构数据。

- SQLite 的 npm test 输出 32 项 PASS。题库结构检查不代表 400 题的史实和答案已经审核。
- 本地 PostgreSQL 19 测试版通过 Unix socket 运行，SHITU_PG_TEST=1 node test.mjs 输出 10 项 PASS。覆盖注册、答题、交易、重启、导出恢复等。50 个虚构账号并发读榜一轮 837 ms，仅为本机结果。
- SQLite 50 账号独立快照迁入新 PostgreSQL schema，读回比对通过。登录会话按设计清除。
- storage.test.mjs 检查双连接抢同一单仅一次成功，重复回执触发事务回滚，拒绝重复初始化。初检发现快照可能保留旧的角色余额，改用规范化账目生成快照后，快照与当前状态一致。修正后复跑该专项和部署包检查。
- python release.py 和 node verify-release.mjs 验证独立解压启动、本地 SQLite、43 个 WebP、权限、备份恢复、旧会话失效和重新登录。运行包 70 项，SHA-256 为 1969bc0ad2b9ee1d5eeca8ff7ee62bc94e8f05cd50143dfbbe42d04d04fb89e6。
- 未连接 WorkBuddy、Neon 或 Supabase，未验证公网 TCP、证书、云连接池、免费配额或学校网络。未处理真实数据、部署、跑大规模经济模拟或重新验收全部前端。上线前按 DATABASE.md 在隔离库联调。

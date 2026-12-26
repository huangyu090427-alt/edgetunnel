# 工程入口
Node 24，server.mjs 处理 HTTP、排队、身份与业务事务。server/legacy.mjs 处理学习，core、world、society、ranked 处理经济与竞技。public 中部分规则模块由服务端同步导入。public/hall.js 是现有导航。preview 仅生成离线样稿。
两个适配器遵循 run(fn,tick)，回调拿到本次独立状态与回执、流水、归档、存储统计接口，返回 out 和待提交 state。SQLite 使用 BEGIN IMMEDIATE，PostgreSQL 用 control 行锁与版本缓存，提交后发布新缓存。每次仍在内存里重建整个班级，持久化只更新有变动的记录。班内写入串行，适合当前小班设计，跨境延迟可能影响轮询和对战。多班使用独立 schema 和实例。

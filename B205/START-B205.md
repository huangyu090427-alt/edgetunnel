# 接续开发：史途 B2-05
当前交付是 B2-05 玩法重构候选。先读 B205-REPORT.md、部署配置-B205.md、B205-CONTRACT.md、B205-ITEMS/GROWTH/GACHA/GEAR/MANOR/ UI-QA 文档。保留现有04A原画/姿态/七槽/数据库schema6；原有 BETA2-PROGRESS.md 与 START.md 后半的旧任务只作历史。
实际统一接口：ShituItems、ShituGacha、ShituEquipment、Voyage.growth、ShituPet、Manor。新脚本已在 index.html、preview/build.py、server.mjs 静态白名单接入。新增存档字段按缺省兼容；角色号6保留空缺。不要把试玩测试资产导入正式班级。开发者先本地验证 npm test、npm run test:b205，以及 qa/b205-ui.py、qa/b205-study-browser.py，发布包 python3 release.py + node verify-release.mjs；真实数据库按 DATABASE.md 与 部署配置-B205.md。
下一轮优先由 Codex 审定自然姿态与美术母版，再扩充真正独立服装；B2-06 统一二级 UI，B2-07 补绘，B2-08 演出，B2-09 财政/竞技全面整合；继续正式题库出处校勘、真实部署准备。未经用户授权不得实际发布、删除原工程或改真实班级。

最终出给老师的普通单HTML为 Shitu-B2-05-轻量直开.html（离线，推荐）；极简压缩版是同一轻量内容的自解包包装。完整未压缩预览、源码和运行部署包独立保存。压缩工具的试验依赖不进入运行包。

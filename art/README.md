# 美术接入 · Beta 1 候选版

新图集由 public/tailor.js、companions.js、heritage.js、manor.js 读入，统一形象使用 public/appearance.js。运行时只读取 public 下的 WebP。新增 PNG 母图单独打包，与相应 WebP 同名。旧红蓝母版和生肖、成年神兽图集沿用 Alpha 5。此处 build.py 为旧版导入工具，不能用它批量覆盖当前衣橱。

- role0 至 role7 对应沈砚、沈知微、埃文、艾琳、陆明珠、顾衡、诺拉、莱昂。一般从左至右为典礼、日常、行动。role1 只有日常和行动，典礼用 red.webp。按 tailor.js 的 edges 获取裁切，不直接按三等分切所有人物。
- evo0、evo1、evo2 为幼年、成长、觉醒。每张六列三行，按 realm.js 的 beasts 顺序。成年沿用 zodiac.webp 和 myths.webp。
- rooms 与 shards 为博物馆六厅与教学藏品。eastland 和 westland 各十六个格位，前十五个物件可操作，末位是扩建主宅。
- proof/机制与美术索引.md 有锚点、部位、组合与体积。proof/a7-mix.jpg、a7-silhouette.jpg 每行前三列为三整装，其余六列是实际搭配。b1-merchant.jpg 是商系派生外观。b1-ornament.jpg 为四星衣镜。a8-book.jpg 记录四阶段。
- 原图没有完整分层。下一轮应从沈知微三款同姿配准开始，先分前后发、腕与袖、手持、鞋、前后裙和上衣，再检查伸手、收手与鞋帮遮挡。人物造型保持历史幻想风格。完整分层前不得把整装皮肤作为任意袖、鞋、发型出售。

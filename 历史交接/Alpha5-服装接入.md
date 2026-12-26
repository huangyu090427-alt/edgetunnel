# 《史途》衣冠工坊交付说明

保留原来的整套立绘。每位角色可单独交付分层版，未提供的角色继续使用矢量试装人偶。分层服装目前是两款外观选项，装备品质和持有权另算。

把角色文件分别放在 art/0（沈砚）、art/1（沈知微，旧名云舒）、art/2（埃文）、art/3（艾琳）。每个提供的目录应有 13 张 800 × 1200 RGBA 透明 PNG，统一坐标，禁止逐层裁边。未提供的角色无需创建目录。

|从后到前|文件名|说明|
|---|---|---|
|后发|back0.png、back1.png|与前发编号匹配|
|素体|body.png|含面部与基础内衬|
|鞋履|boot0.png、boot1.png|遮挡脚部|
|下装|lower.png|覆盖鞋帮|
|上衣|coat0.png、coat1.png|两款应共用手部位置|
|手|hand.png|覆盖袖口|
|前发|hair0.png、hair1.png|对应后发|
|头饰|hat0.png、hat1.png|无头饰也请提供透明图层|

在项目根目录运行 python3 art/build.py，版本库保存生成的 public/wardrobe.js。用可信原图，脚本仅检查头信息。按需运行 python3 preview/build.py 更新离线版。进角色页打开分层试装，逐件切换、保存，检查大厅、领奖台和导出的 PNG。选回整套礼服可恢复完整立绘。未接入骨骼动画。

## Alpha 4 与 A3 的交接

角色 ID 为 0 沈砚、1 沈知微、2 埃文、3 艾琳。继续使用原数字 ID，旧日志无需重命名。普通整套默认索引为 1，沈知微对应凤仪丹阙。允许额外交付 skirt.png、earrings.png、fan.png、pendant0.png 和 pendant1.png，均为同尺寸透明图。星系取 0，匠及商系取 1。旧 look 数组仅控制发型、帽、上衣、鞋，装备使用独立的冠、衣、履、佩字段。

已有自定义 Canvas 绘制器时，可以在 public/appearance.js 末尾注册 globalThis.ShituA3。不要覆盖 public/wardrobe.js 中的构建结果。两个文件在联机与离线构建均会加载。示例接口如下，drawYourA3 由美术模块提供。

```js
globalThis.ShituA3 = {
  supports: (characterId, model) => characterId === 1 && model.layered,
  async draw(ctx, model) {
    await drawYourA3(ctx, model)
    return true
  }
}
```

画布为 800 × 1200。model 包含 characterId、name、defaultSet、outfit、layered、gear、skin、slots、look、skirt、earrings、fan、dye。slots 按部位索引，每项有 id、grade、family、artFamily，同部位以已授权幻化为先。旧角色没有适配时返回 false，沿用原整套或图层试装。请确保图片可被同源 Canvas 导出。用户上传头像优先，未上传时才裁切当前立绘。

目前验证了模拟绘制器与 PNG 图层输入，尚未收到正式 A3 文件。复验入口为 preview/test.py，核对头像、全身、领奖台、同一套衣装导出及整套恢复。

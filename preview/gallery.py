"""Collect the local regression screenshots without modifying the images."""
from pathlib import Path
from base64 import b64encode
from shutil import copyfile
import json
out=Path('../shared')
base=Path('proof')
for key in ['main','west','podium','dress']:
    if (out/('a5-'+key+'.jpg')).exists():
        copyfile(out/('a5-'+key+'.jpg'),base/('b1-'+key+'.jpg'))
sections=[
 ('双城','大明京城与西敏王城','右侧的万象阁直达抽卡。顶部保留教师入口，底部菜单可进入衣橱、庄园、博物馆与公示。',[('b1-main','大明京城 · 沈知微与随行兔'),('b1-west','西敏王城 · 世界史入口')]),
 ('万象阁','金卷开宫，星冕赐福','两城各有一组演出。下面的十连结果来自断网示例，最后两帧用指定样例验证稀有演出。联机服没有指定掉落入口。',[('a6-rite01','东方十连 · 开宫门'),('a6-rite11','西方十连 · 降星冕'),('a6-result01','东方十连结算'),('a6-result11','西方十连结算'),('b1-fixture-SSS','SSS 演示帧 · 隔离样例'),('b1-fixture-SSR','SSR 演示帧 · 隔离样例')]),
 ('命轨','八人，四十八个节点','每人六阶，共需 27 星印。节点按当天有效研习轮次发放不同资源。达到四星可试穿专属礼服，六阶触发圆满反馈。',[('a6-map','查看触发条件和成本'),('a6-lit','点亮后的结果')]),
 ('衣橱','三套版型与饰件搭配','每行同一角色。前三列是典礼、日常、行动，随后六列展示披帛、发簪与腰佩的组合。上衣、手势、前后发与鞋仍随整装切换。四星饰件已有局部动作。',[('a7-dress','试穿与筛选'),('b1-ornament','轻叩衣镜与四星珠链'),('a7-mix','八人实渲染 · 点击放大'),('a7-silhouette','同画面剪影 · 含原画自带头饰'),('b1-merchant','商系织金披风 · 行动装派生'),('b1-dress','原红蓝典藏工坊')]),
 ('灵宠','十八只契约灵宠','每只独立保存亲密、装扮、经验和阶段。喂食、进化、摸头和技能各有反馈，天梯不计宠物收益。',[('a6-rabbit','喂食前'),('a6-fed','喂食结果'),('a8-stages','四阶段进化'),('a8-skill','发动技能'),('a8-book','生肖与神兽 · 三组四阶段')]),
 ('博物馆','从探方到展柜','六厅和七处考古路线，保留旧典藏。复原件与馆室均为二维教学示意，题源和展签待复核。',[('a9-main','博物馆主厅'),('a9-identify','拼合后回答史料题'),('a9-show','展柜安排与参观收入')]),
 ('庄园','双城共用库存，各存一套布局','每城二十五格，放置十五个独立物件。主宅可扩建。每日水井供应一份基础材料和行动，单人也能完成裁缝订单。',[('a10-east','东方府邸'),('a10-west','西方庄园')]),
 ('联赛','独立天梯与学识榜','联机天梯同题异序，按答案标识判分。下图只展示离线榜台。后端验证记录见 proof/test.log。',[('a11-scholars','学识榜'),('b1-podium','周卷榜台与灵宠')]),
 ('课堂','触控连填与交易公示','连填在断网触屏模拟中完成。登录、成绩和教师控制使用独立服务验证。下图公示为离线示例，四周经济情景使用单独的模拟程序。',[('b1-touch-390','390 × 850 触控模拟'),('b1-touch-820','820 × 600 触控模拟'),('b1-ledger','成交、国库与战力明细')])]
def src(k):
    return 'data:image/jpeg;base64,'+b64encode((base/(k+'.jpg')).read_bytes()).decode()
def section(i,row):
    label,title,desc,images=row
    return f'<section id="p{i}"><small>卷 {i:02d}　{label}</small><h2>{title}</h2><p>{desc}</p><div class="photos">'+''.join(f'<figure><button aria-label="放大{c}"><img loading="lazy" alt="{c}" src="{src(f)}"></button><figcaption>{c}</figcaption></figure>' for f,c in images)+'</div></section>'
page='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>史途 · Beta 1 验收画册</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1925;color:#f3e9d2;font:16px/1.75 Georgia,"Songti SC",serif}main,header,nav>div{max-width:1140px;margin:auto;padding:0 5vw}header{padding-top:64px;padding-bottom:25px}h1,h2{font-weight:500;line-height:1.3;margin:.45em 0}h1{font-size:clamp(36px,5.65vw,68px)}h2{font-size:clamp(24px,3.2vw,38px)}small,figcaption,a{color:#dfbf84}small{letter-spacing:.24em}p{font-family:system-ui,sans-serif;font-size:15px;max-width:740px;color:#c0d0d3}nav{position:sticky;top:0;background:#122536f7;border-block:1px solid #a491684d}nav>div{display:flex;gap:26px;overflow-x:auto}a{padding:12px 0;text-decoration:none;white-space:nowrap}a:hover,a:focus{color:white}section{padding:44px 0 50px;scroll-margin-top:54px;border-bottom:1px solid #ad976c52}.photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin-top:24px}figure{margin:0}button{padding:0;border:0;background:transparent;color:inherit;cursor:zoom-in;width:100%}img{display:block;width:100%;height:auto;max-height:540px;object-fit:contain;border:1px solid #c59d5d55}figcaption{font-size:14px}dialog{max-width:98vw;max-height:97dvh;background:#0a1520;color:white;padding:8px;border:1px solid #bc995e}dialog img{max-height:85dvh;width:auto;max-width:92vw}dialog::backdrop{background:#030609e8}dialog button{font-size:16px;padding:12px;cursor:pointer}footer{padding:42px 0 90px} @media(max-width:680px){.photos{grid-template-columns:1fr}header{padding-top:32px}}
</style><header><small>史途　／　4.0　·　BETA 1　RC1</small><h1>双城周议　验收画册</h1><p>以下画面取自本版浏览器测试，均使用虚构账号。点击图片放大。试玩请打开单独的游戏 HTML。</p></header><nav><div>'''
page+=''.join(f'<a href="#p{i}">{r[0]}</a>' for i,r in enumerate(sections,1))+'</div></nav><main>'
page+=''.join(section(i,r) for i,r in enumerate(sections,1))
page+='''<footer><h2>还需要验证的内容</h2><p>人物同姿分层和衣袖动作、题源与史实、真实设备与托管平台、长期经济平衡及旧 3.5 数据迁移。具体范围与复测命令见开发包的 PROGRESS.md。</p></footer></main><dialog><img alt=""><button>关闭</button></dialog>
<script>const d=document.querySelector('dialog');document.querySelectorAll('figure button').forEach(b=>b.onclick=()=>{d.querySelector('img').src=b.firstChild.src;d.querySelector('img').alt=b.firstChild.alt;d.showModal()});d.onclick=()=>d.close()</script></html>'''
(out/'Shitu-Beta1-gallery.html').write_text(page)
print('Gallery',sum(len(row[3]) for row in sections),'test captures')

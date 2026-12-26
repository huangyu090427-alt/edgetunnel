# 史途 Beta 2 · 01
先读 STATUS.md 和 DATABASE.md。使用 Node 24。PostgreSQL 运行包安装 npm ci --omit=dev，首次初始化或迁移后 npm start。SQLite 模式可直接使用 Node 24。python3 release.py 生成 ../shared/Shitu-B2-01-server.zip。下文仅记录旧 RC1 的本地流程与交付情况，云端一律按 DATABASE.md。

# 史途 4.0 · 双城周议

**Beta 1 候选版 RC1**　从用户提供的 Alpha 5 工程逐版接续。当前适合隔离试班与验收。尚未发布到公网，也没有接触真实学生数据库。

## 先体验

下载 Shitu-Beta1.html 用现代浏览器打开。带 120 张示例学习券，点右侧「万象阁」可以单抽或十连，点角色名可进入衣冠工坊。「角色」菜单内可看命轨和衣橱。「城邦」进入庄园、博物馆和公示。弹窗顶端可直接跳到相应栏目。Shitu-4.0-Beta1.html 保留运行包画质，轻量版压缩了纹理。

试玩使用本机示例账号，刷新会重置。答题、抽卡、配装、喂食、进化、遗址和庄园可操作。共享保底、多人匹配、真实交易、任期、授课与迁移须用联机版验收。部分多人按钮只给示例回执，离线信件不会寄给同学。

## 部署给混元

1. 确认主机支持 Node.js 24、单实例常驻进程、HTTPS 同源反向代理与可持久写入的私有本地卷。若发布服务只能托管静态网页，须将网页和同源 /api/shitu 一并接入有上述能力的应用主机。只分享试玩文件不会建立班级。
2. 解压 Shitu-Beta1-server.zip 到独立应用目录。以含 server.mjs 的目录为工作目录。无第三方运行依赖，不需要安装包。不要把整个目录开成静态站点。对外只转发 Node 端口。
3. 在平台设置 TEACHER_PASSWORD 和 CLASS_KEY。前者至少 12 字符，后者至少 8 字符，使用两段不同的随机值。前者仅给教师，后者仅给本班。程序默认监听 127.0.0.1 的 3000 端口。HOST、PORT 按反向代理配置。单班单进程，避免多个写实例共享 SQLite。
4. 默认存档 data/class.sqlite。请把整个 data 目录放在持久私有卷，也可以设置 DB_PATH，并同时持久化同路径加 .backups 的快照目录。部署密钥、存档和快照都不得随前端发送。需要内嵌时，FRAME_ORIGIN 只填获授权父页面的准确 HTTPS 来源，教师页必须单独打开。
5. 从应用目录运行下方命令。学生入口为根路径，教师入口为 /teacher-console.html。前端使用 JSON POST 访问同源接口 /api/shitu。服务器白名单以外的文件不对外提供。首次用空测试库验证两名学生、教师、榜单、重启和恢复，确认权限、网络与数据留存安排后再决定是否试班。

```sh
node --version
node server.mjs
```

## 备份与升级

旧版升级和回滚请先看 MIGRATION.md。停服后先备份到不存在的路径，再从独立快照创建新库。新旧服务不能同时接收同班写入。备份恢复会使旧会话失效，保留学号和个人登录码。已验证 Alpha 5 虚构班级迁移、恢复和回滚。尚无 3.5 hy4 后端存档结构，请勿直接打开其文件。

```sh
node backup.mjs backup data/class.sqlite data/before-beta1.sqlite
node migrate.mjs data/before-beta1.sqlite data/checked-beta1.sqlite
```

## 交付物与验证

- 教师手册.md 说明上课、双倍、账号恢复、抽卡、拍卖和管理。PROGRESS.md 记录七轮实现与未决项。早期文档和「证据」目录仅供追溯。
- 开发包内 public 为前端及图集，server 为业务代码，preview 为单文件构建与浏览器回归，proof 为本版证据，art 为美术接入说明。15 张新 PNG 母图放在单独的美术包里，运行不依赖 PNG 包。
- Node.js 24 可直接运行 npm test。完整回归还需要 Bash、Python 3、Playwright、/usr/bin/chromium 和 ImageMagick 的 convert。部署演练另需 unzip 和可选的原版 Alpha 5 运行包。打包用 Python 标准库，构建物写入上级 shared 目录。以下命令均在开发包根目录执行。完整回归会刷新 proof 中的测试记录，并创建隔离测试库。

```sh
npm test
node economy.mjs
node catalogue.mjs
bash check-beta.sh
python3 release.py
node verify-release.mjs ../shared/Shitu-Beta1-server.zip
```

执行最后一条时可追加 Alpha 5 运行包的绝对路径作为第二个参数，以重现跨版演练。历史包包含 Git 提交及 alpha5 至 alpha11 和 beta1-rc1 标签。恢复代码可执行以下命令。

```sh
git clone -b beta1 Shitu-Beta1-history.bundle Shitu
git -C Shitu switch --detach beta1-rc1
```

## 验收边界

新衣橱能搭配整装、披帛、发簪和腰佩。动作限部分饰件与环境。三套服装的前后发、鞋、袖、手势没有全部独立分层。教学插画为二维示意，400 道题目未经原卷逐条校勘。模拟班级仍有净增发与余额差距扩大。浏览器触控模拟无法代表鸿蒙平板、辅立码课和 WorkBuddy 的真实环境。请依 PROGRESS.md 的未决清单验收。

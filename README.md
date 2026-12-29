# Coast Rush · 海岸疾驰

**[在线试玩](https://keweidong.github.io/CoastRush/)** · 按住 W 或 ↑ 起步，左右转向，空格加速。手机建议横屏。

![海岸疾驰比赛画面](previews/boost.png)

Cocos Creator 3.8.8 的原创单人 3D 竞速项目。目标平台为 Web Mobile，桌面浏览器也可运行。赛车、道路、护栏、岛屿和棕榈树都由 TypeScript 生成。无需外部游戏资源或账号。

## 运行

- 已构建版需要 Node.js 18 或更新版本。在 Windows 下双击 `Play.cmd`，保持窗口打开，浏览器访问 [http://127.0.0.1:8321](http://127.0.0.1:8321)。关闭窗口或按 Ctrl+C 即可停止。也可以在项目根目录执行 `node tools/serve.cjs 8321`。端口冲突时可自行换端口。
- 编辑器使用 Cocos Dashboard 导入含 `package.json` 的项目根目录，指定 Creator 3.8.8，打开 `assets/CoastRush.scene` 并选择浏览器预览。场景中预放的是启动节点，运行后创建 3D 场景、跟随相机和界面。
- 重新发布时选择 Web Mobile，启动场景为 CoastRush，输出位置为 `build/web-mobile`。也可用 PowerShell 执行 `./tools/build.ps1 -Editor '你的安装目录\CocosCreator.exe'`。发布时须保留输出目录结构，使用 HTTP 访问。

## GitHub Pages

站点从 `main` 分支的 `/docs` 发布。`docs/.nojekyll` 用于保留引擎生成的下划线开头的文件。重新构建 Web Mobile 后，在项目根目录运行 `node tools/pages.cjs`，检查并提交 `docs` 的变更，推送到 `main` 即可更新网站。本地预览优先使用 `build/web-mobile`，没有本地构建时使用仓库中的 `docs`。

## 驾驶

|操作|键盘|
|---|---|
|开始、继续或结算后下一场|Enter|
|油门 / 刹车|W / S 或 ↑ / ↓|
|向左 / 向右|A / D 或 ← / →|
|氮气加速|按住空格或左 Shift|
|暂停 / 返回|Esc 或 P|
|重赛 / 车库 / 音效|R / G / M|

触屏建议横屏。按住油门并同时点按左右转向，按住右下角 NITRO 面板使用氮气。起步需要踩油门。蓝色晶体补充能量并奖励金币，青色箭头提供短时加速，开氮气可冲破橙色路障。高速进弯会向外滑移，提前调整方向可减少擦碰。

可与 5 辆 AI 对手竞速。完成比赛依次解锁珊瑚海湾、落日群岛和极光海峡。车库提供 5 种涂装和极速、加速、操控三项升级，每项 4 级。进度保存在当前浏览器同源的 localStorage，键名为 `coast.rush.1`。切换域名、端口、浏览器或清除站点数据会影响可见进度。

## 代码结构

|文件|职责|
|---|---|
|`assets/Rally.ts`|Cocos 组件、启动与帧更新|
|`assets/Race.ts`|赛道曲线、驾驶模型、对手、道具、排名与奖励|
|`assets/Coast.ts`|赛道分块、环境、视距控制、相机与车辆位置|
|`assets/Geometry.ts`|顶点色网格、车身和轮胎造型|
|`assets/Hud.ts`|Web Canvas 界面、键盘、指针操作与本地存档|
|`assets/Motor.ts`|Web Audio 合成的引擎与事件音效|

采用街机式驾驶模型。Web 界面依赖浏览器 DOM，原生 App 和小程序需要适配界面、输入及音效。当前为本地单人模式，不含在线服务、广告或内购。

## 验证

使用 Creator 完成首次导入后可运行 `tsc --skipLibCheck`。通过 `node tools/sim.cjs` 自动模拟三条路线，依赖本地 TypeScript，可用 TS_PATH 指向模块目录。可选的 `tools/check.cjs` 使用 Playwright Firefox 进行浏览器检查，PW_PATH 可指定 Playwright 包路径。参数 full、finish 和 touch 分别用于基础操作、结算和触屏布局检查。

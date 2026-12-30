# Coast Rush · 海岸疾驰

**[已发布版本](https://keweidong.github.io/CoastRush/)** · 按住 W 或 ↑ 起步，左右转向，空格加速。手机建议横屏。

![海岸疾驰 COMET](previews/main.png)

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

![双喷口加速效果](previews/boost.png)

## 八站巡回赛

点击主页赛道名称打开选站表。每次完赛解锁下一站，保存各站最快用时。比赛由玩家与 5 辆 AI 赛车参加。发光拱门标记桥梁与隧道路段，粉色双箭头路障会横移。从第 4 站起，拾取紫色十字护盾可以抵消一次路障撞击。氮气会优先冲破路障并保留护盾。

|站次|路线|距离|主要挑战|
|---|---|---:|---|
|01|珊瑚海湾|1,450 m|补能、静态路障|
|02|落日群岛|1,840 m|拱桥冲刺|
|03|极光海峡|2,160 m|移动路障|
|04|琥珀峡谷|1,960 m|连续急弯、护盾|
|05|月光港口|2,240 m|霓虹隧道|
|06|翡翠山脊|2,380 m|连续坡顶和变向|
|07|赤霞长堤|2,570 m|高速移动障碍|
|08|天际环湾|2,860 m|隧道、弯道和移动路障组合|

每场基础奖励按第 1–6 名分别为 225、193、161、129、97、65 币。第 2 站起每多一站增加 12 币，首通追加 80 币。拾取晶体额外获得 10 币，氮气冲破路障获得 15 币。

## 车库与成长

车库中点击箭头或按方向左右键看车，已解锁车辆会自动选中，锁定车型仅作预览。每辆车独立保存涂装和性能，5 种颜色均可免费选择。领奖台次数指累计进入前三的次数。

|车型|解锁|极速 km/h|加速 m/s²|横移 m/s|
|---|---|---:|---:|---:|
|COMET 均衡跑车|初始|209|18|11|
|MANTA 轻量敞篷|1 次领奖台或通过第 1 站|202|21|13|
|TORQUE 肌肉轿跑|3 次领奖台或通过第 3 站|223|20|10|
|PRISM 原型赛车|6 次领奖台或通过第 6 站|230|21|12|

每项升级 6 级，单级价格分别为 110、195、280、365、480、620 币。极速每级增加 9 km/h，加速增加 2.4 m/s²，操控增加 0.75 m/s 横移速度并减轻弯道外滑。界面显示升级前后值，满级不可再扣款。

存档保存在同源 localStorage 的 `coast.rush.1`。原有金币、关卡进度、涂装和改装等级会迁移，旧版本改装归入 COMET。旧版未记录完赛用时与领奖台，首次建立用时记录会获得首通奖励。切换域名、端口、浏览器或清除站点数据会影响可见进度。

按 G 打开车库，在车身上左右拖动鼠标或手指可旋转视角。切换车型时会保留观察角度，未解锁的车型也能预览。刹车时尾灯增亮，高速急转或制动时轮胎冒烟，碰撞和拾取的粒子颜色随事件变化。

| COMET | MANTA |
|---|---|
| ![COMET](previews/garage.png) | ![MANTA](previews/roadster.png) |
| TORQUE | PRISM |
| ![TORQUE](previews/torque.png) | ![PRISM](previews/prism.png) |

另可查看 [COMET 前灯](previews/nose.png)、[刹车与胎烟](previews/braking.png) 和 [手机横屏氮气](previews/mobile-boost.png)。

## 代码结构

|文件|职责|
|---|---|
|`assets/Rally.ts`|Cocos 组件、启动与帧更新|
|`assets/Season.ts`|赛道与车辆配置、升级、解锁、存档迁移|
|`assets/Race.ts`|赛道曲线、驾驶模型、对手、道具、排名与奖励|
|`assets/Coast.ts`|赛道分块、环境、视距控制、相机与车辆位置|
|`assets/Geometry.ts`|顶点色网格、网格缓存与共享材质|
|`assets/Coachwork.ts`|四款车的车身截面、座舱、灯组、轮毂、排气与氮气喷焰|
|`assets/Effects.ts`|相机投影、灯光辉光、胎烟、护盾、碰撞和拾取特效|
|`assets/Hud.ts`|Web Canvas 界面、键盘、指针操作与本地存档|
|`assets/Motor.ts`|Web Audio 合成的引擎与事件音效|

采用街机式驾驶模型。Web 界面依赖浏览器 DOM，原生 App 和小程序需要适配界面、输入及音效。当前为本地单人模式，不含在线服务、广告或内购。

## 验证

使用 Creator 完成首次导入后可运行 `tsc --skipLibCheck`。通过 `node tools/sim.cjs` 自动模拟八条路线，依赖本地 TypeScript，可用 TS_PATH 指向模块目录。可选的 `tools/check.cjs` 使用 Playwright Firefox 进行浏览器检查，PW_PATH 可指定 Playwright 包路径。参数 full、finish、season 和 touch 分别用于基础操作、结算、车库与选站、触屏布局检查。

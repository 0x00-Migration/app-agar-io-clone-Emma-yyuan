# Agar.io Clone for Dopame OS

中文 | [English](README.en.md)

> 状态：迁移完成，待主办方验收（2026-12-09，提交 `edbfdea`）。用 acdev 1.2.3-ces.7（主办方 12/08 起使用的 CES 版）打包通过（`acdev check`、`acdev build`），端到端测试 8 个（2 个文件）在真实运行时里连续跑两遍全部通过（见「端到端测试」）。也在主办方稳定镜像（`dopameos-20261205`）的 Dopame OS 虚拟机里装好打开过，界面和后端都正常。

一个多人"吃球"小游戏：用鼠标控制自己的细胞，吃食物和比自己小的玩家来变大。这个仓库把它迁到 Dopame OS 上，作为一个带后端的 Dopame 应用运行：游戏服务器是应用的后端，每个窗口是一个玩家。

## 界面截图

用 acdev 的本地运行时截取（`app.screenshot`）。方向键里左右两个箭头在这台电脑的测试字体里显示成方框，在 Dopame OS 里是 ◀ ▶。

| 开始页 | 游戏中（排行榜、小地图、方向按钮、聊天框） | 800x600 小窗口 |
| --- | --- | --- |
| ![开始页](docs/start.png) | ![游戏中](docs/game.png) | ![小窗口](docs/small-window.png) |

## 原项目

- 地址：https://github.com/owenashurst/agar.io-clone
- 版本：提交 `cb8c121`（2025-04-30，原项目没有发布标签），以 git 子模块放在 `upstream/`
- 许可证：MIT（见 `LICENSE`，原样保留）

## 怎么装

```sh
git clone https://github.com/0x00-Migration/app-agar-io-clone-Emma-yyuan.git
cd app-agar-io-clone-Emma-yyuan
acdev install        # 打包并装进 Dopame OS，不用联网
```

装好就能用，不用补依赖、改配置或敲命令。

## 仓库结构

```
upstream/                    原项目，git 子模块，固定在 cb8c121
patches/                     对原项目的改动，一个补丁一件事
scripts/build.mjs            从 upstream/ + patches/ 生成下面这些文件
index.html, public/          生成的页面（原项目 src/client，app.js 由 webpack 打包）
icon.png                     应用图标（为这个应用新画的）
src/vendor/agar-server.mjs   生成的游戏服务器（原项目 src/server 连同 npm 依赖打成一个 ES 模块）
src/server.js                后端入口，加载上面的服务器
acde.config.jsonc            应用配置：入口、后端、总管能调用的 action
e2e/                         端到端测试（acdev test）
```

生成的文件已经提交，`acdev build` 不需要联网，也不需要再装 npm 包。要从原项目重新生成：

```sh
git submodule update --init
bun scripts/build.mjs
acdev check
acdev build
```

## 改了什么

| 补丁 | 改了什么 | 为什么 |
| --- | --- | --- |
| `0001` | 去掉 sqlite3：聊天记录和管理员登录失败记录改成写进后端日志 | sqlite3 是 Bun 加载不了的原生模块；原项目只往里写、从不读回 |
| `0002` | 服务器检查每条消息的格式，不再给已关闭的连接发消息，观战者离开后不再给他推送 | 原项目收到格式不对的消息会抛异常；一个应用的所有窗口共用一个后端，后端崩了所有窗口都断 |
| `0003` | 去掉从 CDN 加载的 jQuery，改用普通 DOM 事件；输入框、按钮、画布、排行榜、聊天都有名字和角色；"Play" 按钮不再包在 `<a>` 里 | 应用不依赖外网；总管 AI 靠元素的名字和角色操作页面 |
| `0004` | 设置里的复选框真正生效（原项目接到了一个不存在的对象上，勾了没反应），设置和上次的昵称存在 localStorage，关掉再打开还在；"Rounded food" 真正改变食物形状；聊天命令（`-dark`、`-border` 等）改了设置，复选框也跟着变 | 原项目的设置不起作用，也不保存 |
| `0005` | 服务器只在给了 `AGAR_CLIENT_DIR` 时才提供页面文件 | Dopame 运行时自己从应用包里提供页面；打包后的服务器旁边没有 `src/client` |
| `0006` | 心跳除了跟着动画帧发，每秒还按定时器发一次 | 窗口被挡住或在后台时动画帧会停，原来 5 秒后服务器就把玩家踢掉，两个窗口没法一直待在同一局 |
| `0007` | 新功能（见下面的「新功能」） | |
| `0008` | 心跳超时从 5 秒放宽到 65 秒 | 窗口隐藏或最小化时，定时器可能一分钟才跑一次；断开的连接仍由 Socket.IO 自己发现 |
| `0009` | 界面重新设计：开始页、排行榜、聊天框、方向按钮；世界外变暗并画出边线 | 原页面是白卡片加绿按钮；球贴墙时看不出是墙 |
| `0010` | 新功能：吃东西的效果（碎屑、+N、弹一下、轻响）和立体球 | 让"吃"有感觉 |
| `0011` | 球贴墙时保持圆形；排行榜去掉空行 | 原项目球的三分之二可以越过边界，画出来像半个球 |
| `0012` | 回车改用 keydown；电脑玩家数在输入时就生效；开始页加 **Open another window** | 见「运行时里发现并修好的问题」 |
| `0013` | 新功能：总管能调用的 6 个 action | 见「总管」 |
| `0014` | 小窗口：聊天框一直显示，小地图、方向键和聊天框缩小，互不遮挡；原项目给手机用的两张按钮图不再显示 | 原项目窗口窄于 1224 px 就藏起聊天框（核心功能 5 用不了）；方向键里已经有 Split 和 Feed |

## 服务

- 随包带的：没有。后端是原项目的 Express + Socket.IO 游戏服务器，在 Dopame OS 上由 Bun 运行。
- 现场安装的：没有。
- 通信方式：服务器监听 `PORT`（Dopame 运行时把它改成本应用私有的 AF_UNIX 套接字），`IP` 设为 `127.0.0.1`；页面用同源的 Socket.IO 连接（`/socket.io/`）。
- 后端的 `lifetime` 是 `app`：同一个应用的多个窗口共用一个游戏服务器，在同一个世界里。
- 数据：游戏本身不存数据；设置和昵称存在页面的 localStorage 里。

## 核心功能怎么验

1. 输入昵称进入地图，鼠标控制细胞移动：在 **Player name** 里输入昵称（字母、数字或下划线），点 **Play** → 进入地图，细胞跟着鼠标走。
2. 吃食物变大，排行榜实时更新：移动到彩色小点上 → 细胞变大；右上角 **Leaderboard** 按大小排序，随着变化更新。
3. 两个窗口进同一局，互相看得见，大的能吞小的：再打开一个应用窗口，换一个昵称点 **Play** → 两个窗口里都能看到对方；把一方吃大后去碰小的一方 → 小的被吞掉，显示 "You died!"，回到开始菜单。
4. 分裂和喷射：在游戏里按 **空格** → 细胞分裂成两个；按 **W** → 喷出一小团质量。
5. 游戏内聊天：在左下角 **Chat message** 输入框打字回车 → 另一个窗口的聊天框里出现这条消息。

## 新功能

1. **电脑玩家**：开始菜单的 **Computer players** 填 0–8（或在聊天里输入 `-bots 3`），世界里就有这么多电脑玩家。它们找最近的食物吃，躲开能吃掉它们的大玩家，追比自己小的玩家；会出现在排行榜上，被吃掉几秒后重新出现。一个人也能玩出吞噬和被吞噬。数量会保存，重开应用还在。
   - 验证：填 `4`，点 **Play** → 几秒内排行榜出现 Bot_Ada、Bot_Ben 等 4 个名字。
2. **战绩**：死亡后回到开始菜单，显示这局最大质量和存活时间，以及历史最好成绩（保存在本机，重开应用还在）。
   - 验证：玩一局被吃掉 → 开始菜单出现 "Last game: mass …, … alive. Best: mass …"。
3. **小地图**：右下角显示整个世界和你的位置，以及你能看到的其他玩家；设置里 **Show minimap** 可以关掉（会保存）。
   - 验证：进入游戏 → 右下角出现小地图，白圈是自己，跟着移动。
4. **不用鼠标也能玩**：屏幕下方有 **Move up / Move left / Stop / Move right / Move down / Split / Feed** 按钮；方向键也能控制（原项目已有）。动一下鼠标就交还给鼠标控制。
   - 验证：点 **Move down** → 细胞一直往下走；点 **Stop** → 停下。

5. **吃东西有手感**：吃到食物时，碎屑被吸进球里，头顶飘出 `+1`，球轻轻弹一下，有一声轻响；吞掉别的玩家时爆开更大，飘出 `+质量`。球、食物和病毒都画成有光泽的立体球。世界外面变暗，边上有蓝线，球贴墙时保持圆形（原项目会被切成半个）。纯画面效果，不改游戏规则；系统开了"减少动态效果"时自动减少。
   - 验证：进游戏，吃一个食物 → 看到碎屑和 `+1`；走到世界边上 → 球是圆的，外面是暗色。

## 总管

### 总管能操作

总管按页面语义树里的角色和名字操作界面，不用按像素坐标操作鼠标（页面是英文界面，名字如下）：

- 开始页：**Player name** 是文本框；**Computer players** 是数字框（`spinbutton`）；**Play** 是按钮（不再包在 `<a>` 里）；**Settings** 是按钮，里面的复选框都有名字，如 **Show mass**；**Open another window** 是按钮。
- 游戏中：**Movement** 是一组按钮（`group`），里面有 **Move up / Move left / Stop / Move right / Move down / Split / Feed**；**Chat message** 是聊天输入框，**Chat messages** 是聊天记录（`role="log"`）。
- 排行榜 **Leaderboard** 是 `role="status"`。
- 自己的质量、细胞数和位置每秒写成文字（隐藏的 `role="status"`，名字是 `playerStatus`）。

端到端测试（`e2e/`）用的就是这些角色和名字。

### 总管能调用

见下面「总管能调用（actions）」。

## 和原项目的不同

- 没有 SQLite 记录；聊天和登录失败记录在后端日志里。
- 页面不再从 CDN 加载 jQuery。
- 设置会保存；原项目的设置复选框不起作用。

## 已知问题

- 按主办方要求用 acdev 1.2.3。acdev 2.0.7 在 Windows 上打包带后端的应用会报路径错误（主办方已确认），不影响 1.2.3。
- 数据：关掉应用再打开，设置、昵称、电脑玩家数和最好成绩还在（存在页面的 localStorage 里）。已在 Dopame 虚拟机里验证（镜像 `dopameos-20261205`：退出应用后、重启会话后都在）。
- **第二个窗口在虚拟机里打不开**：开始页的 **Open another window** 和核心功能 3（两个窗口进同一局）要第二个窗口。`acdev test` 的单应用会话开不了第二个窗口（所以「两个窗口同局」的测试只在桌面会话里跑）；在 `dopameos-20261205` 镜像的虚拟机里验证过，连已声明 `open` 能力的本应用（配置里 `capabilities.open`）调用 `open` 也开不出第二个窗口，平台的做法是把唯一的窗口关掉再重开（平台问题，不是应用的问题）。所以两个真实窗口同局没能验证，也没有用同一个游戏服务器的第二个客户端测过；单个窗口里的游戏、电脑玩家、聊天都测过。

## AI 工具

开发时用了 AI 编码助手 Kiro（Claude），分工如下，每一步都有人检查：

| 做什么 | AI 做的 | 人做的 |
| --- | --- | --- |
| 读原项目 | 读 express + socket.io 服务器和客户端代码，找出 sqlite3、CDN jQuery、keypress 回车等不能直接用的地方 | 决定哪些功能必须保留（核心功能 1-5） |
| 补丁和构建脚本 | 写 `patches/` 里的 14 个补丁和 `scripts/build.mjs` | 看补丁内容，决定要不要 |
| 新功能 | 写电脑玩家、战绩、小地图、方向按钮、吃东西效果 | 选哪些做、看画面是否好看 |
| 总管能调用 | 写 `acde.config.jsonc` 里的 6 个 action 和「每个动作怎么测」表 | 确认哪些 action 要标 destructive |
| 测试 | 写 `e2e/` 里的端到端测试，在本机连跑两遍 | 看测试结果，在虚拟机里打开应用核对 |
| 说明 | 写本说明和英文说明 | 逐项核对说明和实际行为一致 |

AI 没有在运行时被调用：应用本身不连任何 AI 服务，也不联网。

## 总管能调用（actions）

`acde.config.jsonc` 里声明了 6 个 action，页面用 `acde:actions` 回答（补丁 `0013`）。它们按玩家用的同一套按钮操作，游戏规则不变。

| action | 做什么 | 只读 | 会删改数据 |
|---|---|---|---|
| `get_status` | 是否在游戏中、质量、细胞数、位置、排行榜、电脑玩家数 | 是 | 否 |
| `join_game` | 用某个名字进入游戏（已在游戏中时报错，不会替换） | 否 | 否 |
| `move` | 一直向上/下/左/右走，或停下（只是玩家操作，不改已保存的数据） | 否 | 否 |
| `split` | 分裂（同空格键，只影响当前这一局） | 否 | 否 |
| `feed` | 喷出一点质量（同 W 键，只影响当前这一局） | 否 | 否 |
| `set_computer_players` | 设置电脑玩家 0-8 个 | 否 | 是：覆盖已保存的电脑玩家数；调小时会移除已有的电脑玩家 |

标「会删改数据：是」的 action 在 `acde.config.jsonc` 里带 `"destructive": true`；总管调用它们时，Dopame 会先弹出系统确认框，由用户确认后才执行（FAQ Q22）。其余 action 直接执行。

验证：

```sh
acdev action agar-io-clone join_game '{"name":"Agent"}'
acdev action agar-io-clone move '{"direction":"right"}'
acdev action agar-io-clone get_status
```

还没进游戏就移动，回答是错误 `not_playing`，并提示先 `join_game`。

### 每个动作怎么测（总管评测用）

在刚打开、还在开始页的应用上按顺序调用。

| 顺序 | action | 对应核心功能 | 测试数据 | 预期结果 |
|---|---|---|---|---|
| 1 | `get_status` | 查看状态 | `{}` | `playing` 是 `false`，`mass` 和 `cells` 是 `0`，`position` 是 `null` |
| 2 | `move` | 出错时 | `{"direction":"up"}` | 错误 `not_playing`，提示先 `join_game` |
| 3 | `join_game` | 1. 输入昵称进入地图 | `{"name":"Agent"}` | `playing` 变成 `true`，`name` 是 `Agent`，`world` 是 `{"width":5000,"height":5000}`，`leaderboard` 里有 `Agent`；画面进入地图 |
| 4 | `set_computer_players` | 3. 和别的玩家同局（新功能：电脑玩家） | `{"count":2}` | `{"computerPlayers":2}`；几秒内排行榜出现 `Bot_` 开头的名字 |
| 5 | `move` | 1. 控制细胞移动 | `{"direction":"right"}`（细胞在世界右半边时用 `"left"`） | `{"direction":"right"}`；2 秒后再 `get_status`，`position.x` 变大（用 left 时变小） |
| 6 | `move` | 1. 停下 | `{"direction":"stop"}` | `{"direction":"stop"}`；细胞停住 |
| 7 | `get_status` | 2. 吃食物变大、排行榜 | `{}`（等 10 秒左右再调） | `mass` 比加入时大，`leaderboard` 按大小排序 |
| 8 | `split` | 4. 分裂 | `{}` | `{}`；再 `get_status`，质量到 20 以上时 `cells` 变成 2；不到 20 不分裂（原项目规则），先吃一会儿 |
| 9 | `feed` | 4. 喷射 | `{}` | `{}`；有细胞质量到 30 以上时，喷出一小团，这个细胞少 20 质量。比 30 小的细胞不喷，这是原项目的规则 |


## 运行时里发现并修好的问题（补丁 `0012`）

- 运行时里按 Enter 只有 keydown，没有 keypress：原项目用 keypress 处理回车，昵称框回车进不了游戏、聊天发不出去。改成 keydown。
- 测试工具填数字框只发 input 事件：电脑玩家数改成 input 时也生效。
- 新功能：开始页的 **Open another window** 再开一个窗口，两个窗口在同一局。单应用测试会话不能开第二个窗口（`apps.open is not supported in this session`），这个测试只在桌面会话里跑。

## 工具版本

按主办方 2026-12-03 的群公告用 acdev 1.2.3；主办方 12/08 的 CI 改成 CES 版 **1.2.3-ces.7**（PR #1），本仓库现在用这个版本打包和测试。SDK 在项目里（`.acde-sdk/`，`file:./.acde-sdk`），打包不需要联网。

```sh
acdev check
acdev build
acdev test      # 在真实的 acde 运行时里跑端到端测试
```

## 端到端测试

`e2e/` 里的测试在真实运行时里跑，每个测试都从空的数据目录开始，所以也覆盖第一次启动。本机 Windows 上用 acdev 1.2.3-ces.7 连续跑两遍，8 个全部通过：

| 测试 | 查什么 |
|---|---|
| 进入游戏 | 名字出现在排行榜，方向按钮出现 |
| 电脑玩家 | 排行榜里出现 Bot_ |
| 方向按钮 | 点了以后位置变了 |
| 聊天 | 发出的消息出现在聊天记录里 |
| 设置 | 勾选后刷新还在 |
| 总管调用 | join_game、set_computer_players、move、get_status |
| 总管出错 | 没进游戏时移动返回 not_playing |
| 动作表 | 按「每个动作怎么测」一步步调用，每步结果都和表里写的一样 |


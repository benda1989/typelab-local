# 键匠 (TypeLab Local)

中文说明 | [English](README.md)

键匠（英文名 **TypeLab Local**）是一个静态、离线优先的网页打字训练器，灵感来自 keybr.com。它保留了“逐步解锁字母 + 针对弱键练习”的核心训练体验，并加入键盘热力图、街机打字游戏、本地局域网多人竞速和可导入课程数据。

本项目 **没有复制 keybr.com 的资源或源码**。应用默认只使用本地文件：没有外部运行时依赖、字体、统计、追踪脚本或第三方网络请求。

## 功能亮点

- **自适应单人训练**：用伪单词逐步解锁字母，并根据弱键提高对应字符的出现频率。
- **实时数据反馈**：展示 WPM、准确率、错误数、当前焦点键、课程进度、最佳速度、累计字符和连续练习天数。
- **键盘热力图**：高亮当前应按键，并根据练习表现可视化每个键的掌握程度。
- **街机游戏模式**：输入下落单词来开炮命中目标，支持 Classic 和 Kid 两种词库模式。
- **局域网竞速模式**：启动本地服务器后，可以建房、选题、倒计时，并让同一局域网设备实时比赛。
- **可导入课程**：支持粘贴或上传纯文本、CSV、JSON；课程数据中也可以带中文翻译。
- **离线优先 PWA**：第一次通过 HTTP 加载后，Service Worker 会缓存静态资源，方便离线使用。
- **隐私友好**：单人进度保存在浏览器 `localStorage`；多人房间和导入数据只保存在你的本地服务器。

## 界面截图

### 单人练习

单人模式把重点放在自适应文本、当前焦点键、进度条和可拖动的键盘热力图上。

![单人练习界面](docs/screenshots/solo-practice.jpg)

### 打字游戏

Game 模式把练习变成一个小型街机循环：输入下落单词，保护生命值，并通过连贯输入获得更高分数。

![打字游戏模式](docs/screenshots/typing-game.jpg)

### 多人竞速

Race 模式适合课堂、线下活动或局域网练习。第一个进入房间的玩家会成为创建者，可以选择比赛文本并控制开始/重置/解散。

![局域网竞速房间](docs/screenshots/race-room.jpg)

### 设置、导入和进度

Settings 抽屉中包含课程导入、单人练习参数、字号设置、速度历史和弱键建议。

![设置和导入抽屉](docs/screenshots/settings-progress.jpg)

## 本地运行

### 静态单人模式

只需要单人练习和离线缓存时，用这个方式最简单。

```bash
python3 -m http.server 4173
```

然后打开 <http://localhost:4173>。

你也可以直接打开 `index.html`，但 Service Worker 离线缓存只会在 `http://localhost` 或 HTTPS 下生效。纯静态模式不会启用课程导入和多人竞速所需的服务器 API。

### Node 服务器模式

需要导入课程或多人竞速时，使用 Node 服务器。

```bash
npm start
# 或
node server.js
```

打开 <http://localhost:4173>。同一局域网下的其他设备可以打开服务器打印出来的 LAN 地址，例如 `http://192.168.x.x:4173`。

### Go 服务器模式

项目中也包含一个 Go 版本服务器实现。

```bash
go run .
```

它会提供同样的静态页面和本地 API，默认端口同样是 `4173`。

### Go 单文件发布包

构建带内嵌网页资源的跨平台 Go 可执行程序：

```bash
scripts/build-release.sh
```

发布包会输出到 `dist/`，覆盖这些常用平台：

- macOS Intel：`darwin/amd64`
- macOS Apple Silicon：`darwin/arm64`
- Linux x64：`linux/amd64`
- Linux ARM64：`linux/arm64`
- Windows x64：`windows/amd64`

每个压缩包里都包含一个可直接运行的程序和 `README_RUN.txt`。运行程序后，打开 <http://localhost:4173> 即可使用。

### 环境变量

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `PORT` | `4173` | Node 或 Go 服务器监听端口。 |
| `HOST` | `0.0.0.0` | 本地/局域网访问的绑定地址。 |
| `KEYTRAINER_DATA_DIR` | `./data` | 保存 `lessons.json` 和导入课程数据的目录。 |

示例：

```bash
PORT=4180 KEYTRAINER_DATA_DIR=/tmp/key-trainer-data node server.js
```

## 导入打字数据

在应用中打开 **Settings** -> **Text, CSV, or JSON lessons**。支持以下输入：

- 纯文本：每行或每段可以成为一个练习文本。
- CSV：每个逗号分隔的单元格都可以成为一条练习文本。
- JSON：可以是字符串数组、类似 `{ "texts": ["..."] }` 的对象，也可以是带 `translates` 的课程对象。

导入文本会被规范化为小写英文字母和空格，确保当前训练器可以输入。服务器默认会把数据保存到 `data/lessons.json`。

最小 JSON 示例：

```json
{
  "title": "Starter science questions",
  "texts": [
    "why is the sky blue sunlight scatters through the air",
    "why do stars twinkle moving air bends the light"
  ],
  "translates": [
    "为什么天空是蓝色的？阳光会在空气中散射。",
    "为什么星星会闪烁？流动的空气会折弯光线。"
  ]
}
```

## 发起一场多人比赛

1. 启动 Node 或 Go 服务器。
2. 所有参赛者打开同一个服务器地址。
3. 切换到 **Race**。
4. 输入同一个房间号。名字可以不填；空白、**Guest Racer** 或 **Racer** 会由服务器自动分配为 **Racer 01**、**Racer 02** 等。
5. 点击 **Join**。第一个进入房间的玩家会成为创建者。
6. 创建者选择已保存的服务器文本，然后点击 **Start**。
7. 所有人都会看到全屏 3 秒倒计时；倒计时结束前无法输入。
8. 比赛中，某个字符的错误按键只会计一次，但必须按对后才能继续前进。
9. 玩家完成后，输入区会隐藏，最终排名会保留到下一局开始。
10. 使用 **Exit**、**Reset** 或 **Disband** 离开、重置或解散房间。

刷新页面后，玩家 ID、服务器分配/自定义名称、房间、角色和比赛状态会保留，直到玩家退出、房间解散或服务器关闭。

## 项目结构

```text
.
├── index.html              # 静态应用页面
├── styles.css              # UI、布局、游戏、键盘和设置抽屉样式
├── app.js                  # 单人训练、游戏模式、竞速客户端、设置和本地持久化
├── server.js               # 可选 Node 本地/局域网服务器
├── server.go               # 可选 Go 本地/局域网服务器
├── scripts/build-release.sh # 跨平台 Go 发布包构建脚本
├── sw.js                   # 离线 Service Worker
├── data/lessons.json       # 内置/导入的课程数据
├── dist/                   # 生成的发布压缩包
├── docs/screenshots/       # README 截图
├── manifest.webmanifest    # PWA manifest
└── icon.svg                # 应用图标
```

## 开发检查

```bash
npm run check
```

这个命令会检查 `app.js`、`sw.js` 和 `server.js` 的 JavaScript 语法。

可选 Go 检查：

```bash
go test ./...
```

## 备注

- 当前导入提示文本会规范化为英文字母和空格。
- 单人练习进度按浏览器保存在 `localStorage`。
- 多人房间保存在服务器内存中，服务器关闭后会清空。
- 离线缓存需要 `localhost` 这类 HTTP origin 或 HTTPS。

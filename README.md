# TypeLab Local

[中文说明](README.zh-CN.md) | English

TypeLab Local, called **键匠** in Chinese, is a static, offline-first typing trainer inspired by keybr.com. It recreates the core practice loop with local-only progress, adaptive drills, a keyboard heatmap, an arcade typing game, and optional LAN multiplayer races.

It does **not** copy keybr.com assets or source code. The app uses local files only: no external runtime dependencies, fonts, analytics, trackers, or third-party network calls.

## Highlights

- **Adaptive solo drills**: pseudo-word lessons unlock letters gradually and bias prompts toward weak keys.
- **Live performance feedback**: WPM, accuracy, errors, focus key, lesson progress, best score, total typed chars, and streak.
- **Keyboard heatmap**: highlights the current key and visualizes per-key confidence from recent practice.
- **Arcade game mode**: type falling words before they reach the cannon, with classic and kid-friendly word sets.
- **LAN race mode**: run a local server, create a room, choose shared lesson text, and race with nearby devices.
- **Importable lessons**: paste or upload plain text, CSV, or JSON; optional translations are supported in the lesson store.
- **Offline-first PWA**: service-worker caching works after the first HTTP load on `localhost` or HTTPS.
- **Privacy-friendly by default**: solo progress stays in `localStorage`; shared race data stays on your local server.

## Screenshots

### Solo practice

The solo view focuses on adaptive text, the current focus key, the progress strip, and the draggable keyboard heatmap.

![Solo practice dashboard](docs/screenshots/solo-practice.jpg)

### Typing game

Game mode turns typing into a small arcade loop: aim at falling words, keep your lives, and build score through clean input.

![Typing game mode](docs/screenshots/typing-game.jpg)

### Multiplayer race

Race mode is designed for local classrooms, meetups, or LAN practice sessions. The first player in a room becomes the creator and controls the race text and start/reset actions.

![LAN race room](docs/screenshots/race-room.jpg)

### Settings, import, and progress

The settings drawer contains lesson import, solo drill controls, word sizing, progress history, and weak-key recommendations.

![Settings and import drawer](docs/screenshots/settings-progress.jpg)

## Run locally

### Static solo mode

Use this when you only need solo typing practice and offline caching.

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>.

You can also open `index.html` directly, but service-worker offline caching only works from `http://localhost` or HTTPS. Server-backed import and multiplayer race APIs are not available in plain static mode.

### Node server mode

Use this for imported lessons and multiplayer races.

```bash
npm start
# or
node server.js
```

Open <http://localhost:4173>. Other devices on the same network can open the LAN URL printed by the server, for example `http://192.168.x.x:4173`.

### Go server mode

A Go server implementation is also included.

```bash
go run .
```

It serves the same static app and local APIs. The default port is also `4173`.

### Standalone Go release packages

Build cross-platform, self-contained Go executables with embedded web assets:

```bash
scripts/build-release.sh
```

Release archives are written to `dist/` for:

- macOS Intel: `darwin/amd64`
- macOS Apple Silicon: `darwin/arm64`
- Linux x64: `linux/amd64`
- Linux ARM64: `linux/arm64`
- Windows x64: `windows/amd64`

Each archive contains a single runnable executable plus `README_RUN.txt`. After running the executable, open <http://localhost:4173>.

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4173` | HTTP port for the Node or Go server. |
| `HOST` | `0.0.0.0` | Bind address for local/LAN access. |
| `KEYTRAINER_DATA_DIR` | `./data` | Directory for `lessons.json` and imported lesson data. |

Example:

```bash
PORT=4180 KEYTRAINER_DATA_DIR=/tmp/key-trainer-data node server.js
```

## Import typing data

Open **Settings** -> **Text, CSV, or JSON lessons** in the app. Supported inputs:

- Plain text: one lesson per line or paragraph.
- CSV: each comma-separated cell can become one lesson text.
- JSON: either an array of strings, an object like `{ "texts": ["..."] }`, or a lesson object with optional `translates`.

Imported text is normalized to lowercase English letters and spaces so every race prompt is typeable by the current trainer. Server data is saved to `data/lessons.json` by default.

Minimal JSON example:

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

## Run a race

1. Start the Node or Go server.
2. Every racer opens the server URL.
3. Switch to **Race**.
4. Enter the same room code. The name is optional; blank, **Guest Racer**, or **Racer** is assigned by the server as **Racer 01**, **Racer 02**, and so on.
5. Click **Join**. The first player in the room becomes the creator.
6. The creator chooses existing saved server text, then clicks **Start**.
7. Everyone sees a full-screen 3-second countdown. Typing is locked until the countdown ends.
8. During a race, a wrong key is counted once for that character and blocks progress until the correct key is typed.
9. When a racer finishes, their typing area hides and the final ranking stays visible until the next race starts.
10. Use **Exit**, **Reset**, or **Disband** to leave or clean up the room.

Refreshing the page keeps the same player, server-assigned/custom name, room, role, and race state until the player exits, the room is disbanded, or the server shuts down.

## Project structure

```text
.
├── index.html              # Static app shell
├── styles.css              # UI, layout, game, keyboard, and drawer styles
├── app.js                  # Solo typing, game mode, race client, settings, persistence
├── server.js               # Optional Node local/LAN server
├── server.go               # Optional Go local/LAN server
├── scripts/build-release.sh # Cross-platform Go release builder
├── sw.js                   # Offline service worker
├── data/lessons.json       # Curated/imported lesson store
├── dist/                   # Generated release archives
├── docs/screenshots/       # README screenshots
├── manifest.webmanifest    # PWA manifest
└── icon.svg                # App icon
```

## Development checks

```bash
npm run check
```

This validates the JavaScript syntax for `app.js`, `sw.js`, and `server.js`.

Optional Go check:

```bash
go test ./...
```

## Notes

- The trainer currently normalizes imported prompts to English letters and spaces.
- Solo progress is stored per browser in `localStorage`.
- Multiplayer rooms are in memory and are cleared on server shutdown.
- Offline caching requires an HTTP origin such as `localhost` or HTTPS.

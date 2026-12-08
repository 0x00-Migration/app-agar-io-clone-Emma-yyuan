# Agar.io Clone for Dopame OS

[中文](README.md) | English

> Status: migration done, waiting for the organizers' review (2026-12-09, commit `edbfdea`). Packaged with acdev 1.2.3-ces.7 (the CES build the organizers' CI has used since 12/08; `acdev check`, `acdev build`); the 8 end-to-end tests (2 files) pass twice in a row in the real runtime (see "End-to-end tests"). The app was also installed and opened in a Dopame OS VM on the organizers' stable image (`dopameos-20261205`); the interface and the backend both work.

A multiplayer "eat the balls" game: steer your cell with the mouse, eat food and smaller players to grow. This repository brings it to Dopame OS as a Dopame app with a backend: the game server is the app's backend, and every window is a player.

## Screenshots

Taken with acdev's local runtime (`app.screenshot`). In the movement pad the left and right arrows show as boxes in this computer's test font; on Dopame OS they are ◀ ▶.

| Start page | In a game (leaderboard, minimap, movement pad, chat) | 800x600 window |
| --- | --- | --- |
| ![Start page](docs/start.png) | ![In a game](docs/game.png) | ![Small window](docs/small-window.png) |

## Original project

- Source: https://github.com/owenashurst/agar.io-clone
- Version: commit `cb8c121` (2025-04-30; the project has no release tags), as a git submodule in `upstream/`
- License: MIT (see `LICENSE`, kept as is)

## Install

```sh
git clone https://github.com/0x00-Migration/app-agar-io-clone-Emma-yyuan.git
cd app-agar-io-clone-Emma-yyuan
acdev install        # builds and installs it into Dopame OS, no network needed
```

Once installed it works: no extra dependencies, configuration or commands.

## Repository layout

```
upstream/                    the original project, git submodule pinned to cb8c121
patches/                     changes to the original, one patch per change
scripts/build.mjs            builds the files below from upstream/ + patches/
index.html, public/          generated pages (the original src/client; app.js bundled by webpack)
icon.png                     app icon (drawn for this app)
src/vendor/agar-server.mjs   generated game server (the original src/server and its npm dependencies in one ES module)
src/server.js                backend entry, loads the server above
acde.config.jsonc            app config: entry, backend, agent actions
e2e/                         end-to-end tests (acdev test)
```

The generated files are committed, so `acdev build` needs no network and no npm install. To rebuild from the original:

```sh
git submodule update --init
bun scripts/build.mjs
acdev check
acdev build
```

## What changed and why

| Patch | Change | Why |
| --- | --- | --- |
| `0001` | Drop sqlite3: chat and failed admin logins go to the backend log instead | sqlite3 is a native module Bun cannot load; the original only writes to it and never reads back |
| `0002` | The server checks every message's shape, stops sending to closed sockets, and stops pushing to spectators who left | A malformed message threw an exception; all windows of an app share one backend, so a crash drops every window |
| `0003` | Drop jQuery from a CDN and use plain DOM events; inputs, buttons, canvas, leaderboard and chat have names and roles; the "Play" button is no longer wrapped in `<a>` | The app must not depend on the internet; the system agent works by element names and roles |
| `0004` | Settings checkboxes really work (the original wired them to an object that does not exist), settings and the last name are kept in localStorage; "Rounded food" really changes the food shape; chat commands (`-dark`, `-border`, …) update the checkboxes too | The original settings did nothing and were not saved |
| `0005` | The server serves page files only when `AGAR_CLIENT_DIR` is set | The Dopame runtime serves pages from the app package; there is no `src/client` next to the bundled server |
| `0006` | The heartbeat is also sent by a one-second timer, not only on animation frames | Animation frames stop when a window is covered or in the background, and the server kicked the player after 5 s, so two windows could not stay in the same game |
| `0007` | New features (see "New features") | |
| `0008` | Heartbeat timeout raised from 5 s to 65 s | Timers in hidden or minimized windows can run as rarely as once a minute; dead connections are still found by Socket.IO itself |
| `0009` | New look: start page, leaderboard, chat box, direction buttons; outside the world is darkened and the edge is drawn | The original page was a white card with a green button, and you could not see the wall |
| `0010` | New feature: eating effects (crumbs, +N, a small bounce, a soft sound) and shaded 3D-looking balls | Make eating feel like eating |
| `0011` | Balls stay round at the wall; no empty rows in the leaderboard | In the original two thirds of a ball could cross the edge, so it looked like half a ball |
| `0012` | Enter handled on keydown; the computer player count applies while typing; **Open another window** on the start page | See "Problems found in the runtime and fixed" |
| `0013` | New feature: 6 actions the system agent can call | See "System agent" |
| `0014` | Small windows: the chat always shows; minimap, direction pad and chat shrink and do not overlap; the original phone buttons (two images) are hidden | The original hid the chat below 1224 px, so core function 5 was gone; the direction pad already has Split and Feed |

## Services

- Bundled: none. The backend is the original Express + Socket.IO game server, run by Bun on Dopame OS.
- Installed on site: none.
- Communication: the server listens on `PORT` (the Dopame runtime turns it into the app's private AF_UNIX socket) with `IP` set to `127.0.0.1`; pages connect same-origin with Socket.IO (`/socket.io/`).
- The backend `lifetime` is `app`: all windows of the app share one game server and play in the same world.
- Data: the game keeps no data; settings and the name are in the page's localStorage.

## Core functions: how to verify

1. Enter a name, join the map and steer with the mouse: type a name in **Player name** (letters, digits or underscore) and click **Play** → you are on the map and the cell follows the mouse.
2. Eat food to grow; the leaderboard updates live: move over the colored dots → the cell grows; the **Leaderboard** at the top right is sorted by size and updates.
3. Two windows in the same game see each other, and the bigger eats the smaller: open another app window, use another name and click **Play** → both windows show both players; grow one and touch the smaller one → the smaller one is eaten, sees "You died!" and is back at the start menu.
4. Split and feed: press **Space** in the game → the cell splits in two; press **W** → it ejects a little mass.
5. In-game chat: type in **Chat message** at the bottom left and press Enter → the message shows up in the other window's chat.

## New features

1. **Computer players**: set 0–8 under **Computer players** on the start menu (or type `-bots 3` in the chat) and that many computer players join the world. They go for the nearest food, run from players that can eat them and chase smaller ones; they are on the leaderboard and come back a few seconds after being eaten. One person alone can now eat and be eaten. The number is saved.
   - Verify: set `4` and click **Play** → within seconds the leaderboard shows 4 names like Bot_Ada and Bot_Ben.
2. **Score**: after dying, the start menu shows this game's top mass and time alive, plus your best ever (kept on this device).
   - Verify: play until eaten → the start menu shows "Last game: mass …, … alive. Best: mass …".
3. **Minimap**: the bottom right shows the whole world, your position and the players you can see; **Show minimap** in the settings turns it off (saved).
   - Verify: join a game → a minimap appears at the bottom right; the white circle is you and moves with you.
4. **Play without a mouse**: buttons at the bottom: **Move up / Move left / Stop / Move right / Move down / Split / Feed**; arrow keys work too (already in the original). Moving the mouse hands control back to the mouse.
   - Verify: click **Move down** → the cell keeps going down; click **Stop** → it stops.
5. **Eating you can feel**: eating food pulls crumbs into the ball, shows `+1` above it, gives a small bounce and a soft sound; eating a player makes a bigger burst and `+mass`. Balls, food and viruses are drawn as shiny 3D-looking balls. Outside the world is dark, the edge has a blue line, and a ball at the wall stays round (the original cut it in half). Only visual, the game rules are unchanged; reduced when the system asks for less motion.
   - Verify: join, eat one food → crumbs and `+1`; go to the edge of the world → the ball is round and outside is dark.

## System agent

### The system agent can operate the UI

The agent works through the roles and names in the page's semantic tree, never by pixel position:

- Start page: **Player name** is a text box; **Computer players** is a number box (`spinbutton`); **Play** is a button (no longer wrapped in an `<a>`); **Settings** is a button whose checkboxes all have names, such as **Show mass**; **Open another window** is a button.
- In the game: **Movement** is a `group` of buttons: **Move up / Move left / Stop / Move right / Move down / Split / Feed**; **Chat message** is the chat input and **Chat messages** the chat history (`role="log"`).
- The **Leaderboard** is a `role="status"`.
- Your mass, cell count and position are written as text every second (a hidden `role="status"` named `playerStatus`).

The end-to-end tests (`e2e/`) use these same roles and names.

### Callable by the system agent

See "Callable (actions)" below.

## Differences from the original

- No SQLite log; chat and failed logins are in the backend log.
- The page no longer loads jQuery from a CDN.
- Settings are saved; the original settings checkboxes did nothing.

## Known issues

- The organizers ask for acdev 1.2.3, which is what this app uses. acdev 2.0.7 fails on Windows when packaging an app with a backend (a path error the organizers confirmed); 1.2.3 is not affected.
- Data: closing and reopening the app keeps the settings, the nickname, the computer player count and the best result (they live in the page's localStorage). Verified in a Dopame VM (image `dopameos-20261205`: the data was there after quitting the app and after restarting the session).
- **A second window does not open in the VM**: the **Open another window** button on the start page and core function 3 (two windows in one game) need a second window. The single-app session of `acdev test` cannot open one (so the two-window game test runs only in a desktop session); in a VM on the `dopameos-20261205` image, even this app, which declares the `open` capability (`capabilities.open` in the config), gets no second window from `open`, because the platform closes the only window and opens it again (a platform issue, not the app's). So two real windows in one game were not checked, and not with a second client of the same game server either; the game, the computer players and the chat were checked in a single window.

## AI tools

An AI coding assistant, Kiro (Claude), was used during development. A person checked every step.

| Task | What the AI did | What the person did |
| --- | --- | --- |
| Read the original | Read the express + socket.io server and client, found what cannot run as is (sqlite3, CDN jQuery, Enter via keypress) | Decided which features must stay (core functions 1-5) |
| Patches and build script | Wrote the 14 patches in `patches/` and `scripts/build.mjs` | Read the patches and decided whether to keep them |
| New features | Wrote computer players, results, minimap, movement buttons, eating effects | Chose which to build and judged how it looks |
| Agent actions | Wrote the 6 actions in `acde.config.jsonc` and the "how to test each action" table | Confirmed which actions are marked destructive |
| Tests | Wrote the end-to-end tests in `e2e/` and ran them twice | Read the results and opened the app in the VM to compare |
| README | Wrote this README and the Chinese one | Checked that the text matches the behaviour |

The AI is not called at run time: the app uses no AI service and no network.

## Callable (actions)

`acde.config.jsonc` declares 6 actions, answered by the page through `acde:actions` (patch `0013`). They press the same buttons a player uses, so the game rules do not change.

| action | Does | Read only | Changes or deletes data |
|---|---|---|---|
| `get_status` | Whether you are playing, mass, cell count, position, leaderboard, computer players | yes | No |
| `join_game` | Join the game with a name (returns an error if already playing, nothing is replaced) | no | No |
| `move` | Keep moving up/down/left/right, or stop (player input only, nothing saved changes) | no | No |
| `split` | Split (same as Space; affects only the current round) | no | No |
| `feed` | Eject a little mass (same as W; affects only the current round) | no | No |
| `set_computer_players` | Set 0–8 computer players | no | Yes: overwrites the saved computer-player count, and removes existing computer players when the count is lowered |

Actions marked "Yes" carry `"destructive": true` in `acde.config.jsonc`; when the agent calls one, Dopame stops at a system confirm dialog first (FAQ Q22). The others run directly.

Verify:

```sh
acdev action agar-io-clone join_game '{"name":"Agent"}'
acdev action agar-io-clone move '{"direction":"right"}'
acdev action agar-io-clone get_status
```

Moving before joining returns the error `not_playing`, with a hint to call `join_game` first.

### How to test each action (for the system agent's review)

Call them in this order on an app that was just opened and is still on the start page.

| Step | action | Core function | Test data | Expected result |
|---|---|---|---|---|
| 1 | `get_status` | state | `{}` | `playing` is `false`, `mass` and `cells` are `0`, `position` is `null` |
| 2 | `move` | errors | `{"direction":"up"}` | error `not_playing`, with a hint to call `join_game` first |
| 3 | `join_game` | 1. enter a name and join the map | `{"name":"Agent"}` | `playing` becomes `true`, `name` is `Agent`, `world` is `{"width":5000,"height":5000}`, `leaderboard` has `Agent`; the screen shows the map |
| 4 | `set_computer_players` | 3. other players in the same game (new feature: computer players) | `{"count":2}` | `{"computerPlayers":2}`; within seconds the leaderboard shows names starting with `Bot_` |
| 5 | `move` | 1. steer the cell | `{"direction":"right"}` (use `"left"` when the cell is in the right half of the world) | `{"direction":"right"}`; 2 s later `get_status` shows a larger `position.x` (smaller with left) |
| 6 | `move` | 1. stop | `{"direction":"stop"}` | `{"direction":"stop"}`; the cell stops |
| 7 | `get_status` | 2. eat food to grow, leaderboard | `{}` (about 10 s later) | `mass` is larger than when joining, and `leaderboard` is sorted by size |
| 8 | `split` | 4. split | `{}` | `{}`; `get_status` then shows `cells` 2 when the mass is 20 or more; below 20 nothing splits (the original rule), so eat for a while first |
| 9 | `feed` | 4. feed | `{}` | `{}`; a cell with mass 30 or more shoots out a little mass and loses 20. Smaller cells do not feed; that is the original game's rule |


## Problems found in the runtime and fixed (patch `0012`)

- In the runtime Enter only fires keydown, not keypress: the original handled Enter on keypress, so Enter in the name box did not start the game and chat did not send. Now keydown.
- The test tool fills number inputs with an input event only: the computer player count now applies on input too.
- New: **Open another window** on the start page opens a second window in the same game. A single-app test session cannot open a second window (`apps.open is not supported in this session`), so that test runs only in a desktop session.

## Tool versions

Following the organizers' group notice of 2026-12-03, acdev 1.2.3; since the organizers changed CI on 12/08 (PR #1) this repository is packaged and tested with the CES build **1.2.3-ces.7**. The SDK is in the project (`.acde-sdk/`, `file:./.acde-sdk`), so packaging needs no network.

```sh
acdev check
acdev build
acdev test      # end-to-end tests in the real acde runtime
```

## End-to-end tests

The tests in `e2e/` run in the real runtime. Each test starts with an empty data folder, so the first start is covered too. Run twice in a row on Windows with acdev 1.2.3-ces.7, all 8 pass:

| Test | Checks |
|---|---|
| Join the game | the name is on the leaderboard and the direction buttons appear |
| Computer players | Bot_ names on the leaderboard |
| Direction buttons | the position changes after a click |
| Chat | a sent message appears in the chat history |
| Settings | a checked box is still checked after a reload |
| Agent actions | join_game, set_computer_players, move, get_status |
| Agent error | moving before joining returns not_playing |
| Action table | calls the steps of "How to test each action" in order; every result is the one the table gives |

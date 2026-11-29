# CrashForge — Build. Break. Rebuild.

[![CrashForge](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/endog-ai/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/endog-ai/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A physics sandbox game that runs in a desktop browser from static files, with no
network request. Build structures and vehicles from beams, boxes, balls, wheels,
ropes and thrusters, then test them: links glow green, yellow, orange and red as
they strain — and snap when they strain too far.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). Pick a tool from the toolbar and build with the mouse:

- **Beam / Box / Rope** — drag to build. Parts snap together when you build near them.
- **Ball / Wheel / Bolt** — click to drop one. Bolts are fixed anchor points.
- **Thruster** — click a part to bolt on a thruster that fires all the time.
- **Pin** — click two parts to pin them together.
- **Grab** — drag parts around. **Erase** — click a part to delete it.
- **A / D** — drive any wheels. **Q** — quake. **K** — arm a bomb, then click to
  detonate. **Space** — pause. **C** — clear. **H** — help.

## Challenges

- **Sky Tower** — build anything above the sky line.
- **Bridge the Gap** — get a ball or box onto the far platform.
- **Rover Run** — drive a wheel to the flag.

Demo builds in the subbar (Tower, Bridge, Car, Catapult) show what the sandbox
can do. Breaking things is half the fun.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game itself, staged
with `?shot=1..4` (see `shots.json`): built parts in motion, a tower mid-collapse,
a build in progress with the toolbar, and a finished construction with every
challenge complete.

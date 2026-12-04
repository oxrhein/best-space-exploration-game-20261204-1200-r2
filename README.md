# SIX DAYS TO KESTREL GATE — 7 worlds, fuel + 6-day clock, scan/discovery/economy

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/oxrhein/best-space-exploration-game-20261204-1200-r2/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/oxrhein/best-space-exploration-game-20261204-1200-r2/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the [make.fun best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200). Pilot Mara Ivers and the survey ship SS Kestrel have six days to chart all seven beacons of the Veil Reach — and bring the ship home before Kestrel Gate seals at dawn.

## The story

The survey ship SS Kestrel has six days. Chart all seven beacons of the Veil Reach, find what the old charts hid, and bring the Kestrel home before the gate seals at dawn. Fuel burns with every thrust. The star Veyla burns anything that flies too close. And the Hollow Moon keeps a secret that changes the route.

## The game

- **Seven named worlds** — Kestrel Gate (home station), Emberfall (lava world, Helium-3), Tidewater (ocean world, salvage), Hollow Moon (a door in a dead moon), The Shroud (a nebula that eats sensors), Rust Anchorage (a fuel depot run by old spacers), and The First Light — hidden until the Star Chart Fragment reveals it.
- **Fuel and time make every route a decision** — thrust burns fuel, the 6-day clock never stops, and refuelling costs credits that only survey data earns.
- **Scanning that answers** — fly close, press SPACE, and the world tells you what it holds: Helium-3 vents, salvage fields, an anomaly, a relic that redraws the map.
- **Discoveries change the next move** — the Hollow Moon's Star Chart Fragment reveals The First Light, the seventh beacon, north of Veyla.
- **Hazards with teeth** — two asteroid belts on the direct routes, and Veyla's flare ring that cooks the hull of any ship that flies too close.
- **A discovery log** — every find is written down with the day and hour it was found, so the run reads like a captain's journal.
- **A living economy** — sell survey data, Helium-3, salvage and anomaly samples at Kestrel Gate; buy fuel and hull plates at the Gate or the Anchorage.
- **Win or lose for real** — chart all seven beacons and dock home before dawn of Day 7, or end adrift, wrecked, or locked out when the gate seals.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Thrust, brake, steer |
| SPACE | Scan the nearest world |
| E | Dock / undock |
| 1 / 2 / 3 (docked) | Buy 25 fuel · repair 10 hull · sell all finds |
| Click a world | Autopilot a course to it |
| M | System map |
| P | Pause · R | Restart · M | Mute |

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome — no build step, no network request: `game/index.html` and its ES modules are plain static files, and all art and sound are drawn and synthesised in code.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/main.js` — game loop, phases, docking, the clock, end conditions
- `game/src/config.js` — tuning, the named worlds, prices, the story
- `game/src/world.js` — builds the Veil Reach: star, worlds, belts, stars
- `game/src/ship.js` — Newtonian thrust and drift, fuel, hull, autopilot
- `game/src/scan.js` — scanning, discoveries, the log, docking services, scoring
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — starfield, worlds, the Kestrel, HUD, log, minimap, screens
- `game/src/audio.js` — synthesised scan pings, discovery chimes, thrust (WebAudio)
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover|scan|relic|gate`)
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own code, taken in desktop Chrome: the launch from Kestrel Gate, a scan of Emberfall in progress, the Star Chart Fragment discovery at Hollow Moon, and the chart-complete homecoming at Kestrel Gate.

## License

MIT — see [LICENSE](LICENSE).

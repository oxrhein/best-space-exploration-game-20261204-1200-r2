// world.js — builds the Veil Reach: the star, the seven worlds, the two
// asteroid belts and the starfield the camera flies through.

import { BELTS, STAR, WORLD_H, WORLD_W, WORLDS, mulberry32 } from './config.js';

// A rock drifting in a belt. Rocks are placed on a jittered ellipse and drift
// slowly along it, so the belts feel alive without ever leaving their lane.
export function buildBelts() {
  const belts = [];
  for (const belt of BELTS) {
    const rand = mulberry32(belt.seed);
    const rocks = [];
    for (let i = 0; i < belt.count; i++) {
      const angle = rand() * Math.PI * 2;
      const squash = 0.55 + rand() * 0.45;
      const x = belt.cx + Math.cos(angle) * belt.rx * squash;
      const y = belt.cy + Math.sin(angle) * belt.ry * squash;
      rocks.push({
        x, y,
        r: 6 + rand() * 11,
        drift: (rand() - 0.5) * 6,
        spin: (rand() - 0.5) * 0.8,
        shade: 0.55 + rand() * 0.45,
      });
    }
    belts.push({ ...belt, rocks });
  }
  return belts;
}

// Three layers of background stars, each with its own parallax depth, so the
// camera feels like it is moving through space instead of over a picture.
export function buildStarfield() {
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const rand = mulberry32(100 + layer * 7);
    const stars = [];
    const count = 260 - layer * 60;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * WORLD_W,
        y: rand() * WORLD_H,
        r: 0.6 + rand() * (1.6 - layer * 0.4),
        twinkle: rand() * Math.PI * 2,
        tint: rand() < 0.12 ? '#ffd9a0' : rand() < 0.24 ? '#a8c8ff' : '#ffffff',
      });
    }
    layers.push({ depth: 0.25 + layer * 0.3, stars });
  }
  return layers;
}

// The mutable world state: which beacons are charted, which finds are taken,
// whether the seventh beacon is revealed, and the discovery log itself.
export function newWorldState() {
  return {
    charted: {},        // world id -> true once its first find is scanned
    found: {},          // world id -> number of finds taken (0, 1 or 2)
    revealed: false,    // the First Light appears once the Fragment is found
    log: [],            // { day, hour, min, text }
    star: { ...STAR },
    belts: buildBelts(),
    starfield: buildStarfield(),
  };
}

export function worldById(id) {
  return WORLDS.find((w) => w.id === id);
}

export function visibleWorlds(state) {
  return WORLDS.filter((w) => !w.hidden || state.revealed);
}

// Distance from a point to the nearest belt rock that could touch the ship.
export function nearestRock(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const belt of state.belts) {
    for (const rock of belt.rocks) {
      const dx = rock.x - x;
      const dy = rock.y - y;
      const d = Math.hypot(dx, dy);
      if (d < bestD) { bestD = d; best = rock; }
    }
  }
  return best ? { rock: best, dist: bestD } : null;
}

export function chartedCount(state) {
  return Object.keys(state.charted).length;
}

export function addLog(state, clock, text) {
  const day = Math.floor(clock.minutes / 1440) + 1;
  const mins = Math.floor(clock.minutes % 1440);
  const hour = Math.floor(mins / 60);
  const min = mins % 60;
  state.log.unshift({ day, hour, min, text });
  if (state.log.length > 9) state.log.length = 9;
}

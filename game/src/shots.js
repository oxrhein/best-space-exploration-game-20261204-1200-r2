// shots.js — deterministic screenshot scenes for ?shot=cover|scan|relic|gate.
// Each scene sets the ship, the clock and the log to a fixed moment of a
// good run, then lets the render settle, so the four screenshots show the
// game at its best and most complete. A shot never changes the real game:
// it only runs when the page is opened with ?shot= in the URL.

import { MIN_PER_SEC } from './config.js';
import { addLog, worldById } from './world.js';

function setClock(clock, day, hour, min) {
  clock.minutes = (day - 1) * 1440 + hour * 60 + min;
}

function logAs(state, clock, day, hour, min, text) {
  const keep = clock.minutes;
  setClock(clock, day, hour, min);
  addLog(state, clock, text);
  clock.minutes = keep;
}

// Park the ship beside a world, still, nose pointed at it.
function parkAt(ship, world, dx, dy) {
  ship.x = world.x + dx;
  ship.y = world.y + dy;
  ship.vx = 0; ship.vy = 0;
  ship.angle = Math.atan2(world.y - ship.y, world.x - ship.x);
  ship.autopilot = null;
}

export function applyShot(g, name) {
  const { state, ship, scan, clock } = g;
  if (name === 'cover') {
    // Day 1 morning, just launched: the Kestrel leaves the Gate for Emberfall,
    // the whole Reach ahead of it, log still empty, clock just started.
    setClock(clock, 1, 7, 12);
    ship.x = 860; ship.y = 640;
    ship.vx = 60; ship.vy = -40;
    ship.angle = Math.atan2(520 - 640, 1560 - 860);
    ship.autopilot = { x: 1560, y: 520, name: 'Emberfall' };
    ship.fuel = 96; ship.hull = 100; ship.credits = 40;
    g.phase = 'play';
  } else if (name === 'scan') {
    // Day 2: the scan of Emberfall lands — Helium-3 vents, beacon charted.
    setClock(clock, 2, 10, 41);
    parkAt(ship, worldById('emberfall'), -150, 60);
    ship.fuel = 71; ship.hull = 96; ship.credits = 40;
    state.charted.emberfall = true;
    state.found.emberfall = 1;
    ship.cargo.push({ name: 'Helium-3 vents', credits: 60 });
    logAs(state, clock, 2, 10, 41, 'Beacon charted — Emberfall. Helium-3 vents.');
    logAs(state, clock, 1, 9, 5, 'Beacon charted — Kestrel Gate. Gate manifest.');
    state.found.gate = 1;
    state.charted.gate = true;
    scan.result = {
      world: worldById('emberfall'),
      find: worldById('emberfall').finds[0],
      fresh: true,
    };
    scan.resultAt = clock.minutes;
    g.phase = 'play';
  } else if (name === 'relic') {
    // Day 4: the Star Chart Fragment at the Hollow Moon redraws the map —
    // the First Light appears, and the log tells the story so far.
    setClock(clock, 4, 16, 20);
    parkAt(ship, worldById('hollow'), -120, -40);
    ship.fuel = 44; ship.hull = 82; ship.credits = 128;
    for (const id of ['gate', 'emberfall', 'tidewater', 'hollow']) {
      state.charted[id] = true;
      state.found[id] = 1;
    }
    state.revealed = true;
    ship.cargo = [
      { name: 'Helium-3 vents', credits: 60 },
      { name: 'Sunken salvage field', credits: 45 },
      { name: 'Star Chart Fragment', credits: 120 },
    ];
    logAs(state, clock, 4, 16, 20, 'The Star Chart Fragment reveals THE FIRST LIGHT, north of Veyla.');
    logAs(state, clock, 4, 16, 20, 'Beacon charted — Hollow Moon. Star Chart Fragment.');
    logAs(state, clock, 3, 11, 2, 'Beacon charted — Tidewater. Sunken salvage field.');
    logAs(state, clock, 2, 10, 41, 'Beacon charted — Emberfall. Helium-3 vents.');
    scan.result = {
      world: worldById('hollow'),
      find: worldById('hollow').finds[0],
      fresh: true,
    };
    scan.resultAt = clock.minutes;
    g.phase = 'play';
  } else if (name === 'gate') {
    // Day 6 evening: all seven beacons charted, the Kestrel docks home —
    // the mission-complete screen over a full log and a full hold.
    setClock(clock, 6, 21, 47);
    parkAt(ship, worldById('gate'), 0, 90);
    ship.fuel = 18; ship.hull = 74; ship.credits = 312;
    for (const id of ['gate', 'emberfall', 'tidewater', 'hollow', 'shroud', 'anchorage', 'firstlight']) {
      state.charted[id] = true;
      state.found[id] = 1;
    }
    state.revealed = true;
    ship.cargo = [
      { name: 'Helium-3 vents', credits: 60 },
      { name: 'The First Light', credits: 150 },
      { name: 'Shroud anomaly', credits: 80 },
    ];
    logAs(state, clock, 6, 21, 47, 'Beacon charted — The First Light. The First Light.');
    logAs(state, clock, 6, 18, 3, 'Beacon charted — Rust Anchorage. Anchorage ledger.');
    logAs(state, clock, 5, 14, 55, 'Beacon charted — The Shroud. Shroud anomaly.');
    logAs(state, clock, 4, 16, 20, 'The Star Chart Fragment reveals THE FIRST LIGHT, north of Veyla.');
    logAs(state, clock, 4, 16, 20, 'Beacon charted — Hollow Moon. Star Chart Fragment.');
    // Docked home with the chart complete: HUD, log, dock menu and the
    // Kestrel all visible in one frame.
    scan.dockedAt = 'gate';
    g.phase = 'docked';
    g.dockMessage = 'All seven beacons charted — the Reach is yours, Mara.';
  }
  // Shots are stills: freeze the mission clock so the frame never changes.
  g.shotFrozen = true;
  void MIN_PER_SEC;
}

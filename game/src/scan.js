// scan.js — scanning, discoveries, the captain's log, docking services and
// the win/lose calls. A scan is the game's heartbeat: fly close, hold still
// enough to listen, and the world answers.

import { DOCK_RANGE, PRICES, SCAN, SHIP, TOTAL_DAYS, WORLDS } from './config.js';
import { addLog, chartedCount, visibleWorlds, worldById } from './world.js';

export function newScanState() {
  return {
    active: null,     // { world, progress } while a scan is running
    result: null,     // { world, find, fresh } shown after a scan lands
    resultAt: 0,      // game-minutes timestamp of the last result
    dockedAt: null,   // world id the ship is docked at, or null
    message: '',      // one-line hint for the HUD
    messageAt: 0,
  };
}

// The nearest world the ship could scan right now, or null.
export function nearestScannable(state, ship) {
  let best = null;
  let bestD = Infinity;
  for (const world of visibleWorlds(state)) {
    const d = Math.hypot(world.x - ship.x, world.y - ship.y) - world.radius;
    const range = world.id === 'shroud' ? SCAN.shroudRange : SCAN.range;
    if (d < range && d < bestD) { bestD = d; best = world; }
  }
  return best;
}

// The nearest port the ship could dock at, or null.
export function nearestDockable(state, ship) {
  for (const world of visibleWorlds(state)) {
    if (world.kind !== 'station' && world.kind !== 'depot') continue;
    const d = Math.hypot(world.x - ship.x, world.y - ship.y) - world.radius;
    if (d < DOCK_RANGE) return world;
  }
  return null;
}

export function startScan(scan, state, ship, clock) {
  if (scan.active) return;
  const world = nearestScannable(state, ship);
  if (!world) {
    flash(scan, clock, 'No world in scan range — fly closer.');
    return;
  }
  const taken = state.found[world.id] || 0;
  if (taken >= world.finds.length) {
    flash(scan, clock, `${world.name} is fully surveyed.`);
    return;
  }
  scan.active = { world, progress: 0 };
}

export function updateScan(scan, state, ship, clock, dt) {
  if (!scan.active) return;
  const world = scan.active.world;
  const d = Math.hypot(world.x - ship.x, world.y - ship.y) - world.radius;
  const range = world.id === 'shroud' ? SCAN.shroudRange : SCAN.range;
  if (d > range + 40) {
    // Drifted out of range mid-scan: the signal drops and the scan aborts.
    scan.active = null;
    flash(scan, clock, 'Scan lost — you drifted out of range.');
    return;
  }
  scan.active.progress += dt / SCAN.seconds;
  if (scan.active.progress >= 1) {
    finishScan(scan, state, ship, clock, world);
  }
}

function finishScan(scan, state, ship, clock, world) {
  scan.active = null;
  const taken = state.found[world.id] || 0;
  const find = world.finds[taken];
  state.found[world.id] = taken + 1;
  const fresh = taken === 0;
  if (fresh) {
    state.charted[world.id] = true;
    addLog(state, clock, `Beacon charted — ${world.name}. ${find.name}.`);
  } else {
    addLog(state, clock, `Survey — ${world.name}: ${find.name}.`);
  }
  ship.cargo.push({ name: find.name, credits: find.credits });
  scan.result = { world, find, fresh };
  scan.resultAt = clock.minutes;
  if (world.id === 'hollow' && fresh && !state.revealed) {
    // The Fragment redraws the map: the seventh beacon burns north of Veyla.
    state.revealed = true;
    addLog(state, clock, 'The Star Chart Fragment reveals THE FIRST LIGHT, north of Veyla.');
  }
}

// Docking: the ship hangs still beside the port and the services open.
export function dock(scan, state, ship, clock) {
  const port = nearestDockable(state, ship);
  if (!port) {
    flash(scan, clock, 'No port in docking range.');
    return;
  }
  scan.dockedAt = port.id;
  ship.autopilot = null;
  ship.vx = 0; ship.vy = 0;
  addLog(state, clock, `Docked at ${port.name}.`);
}

export function undock(scan) {
  scan.dockedAt = null;
}

// Buy fuel, repair hull, or sell everything in the hold. Returns a message.
export function buyService(scan, state, ship, clock, service) {
  const port = worldById(scan.dockedAt || '');
  if (!port) return 'Not docked.';
  if (service === 'fuel') {
    if (ship.fuel >= SHIP.fuelMax) return 'Fuel tanks already full.';
    if (ship.credits < PRICES.fuel25) return 'Not enough credits for fuel.';
    ship.credits -= PRICES.fuel25;
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 25);
    return `+25 fuel — ${PRICES.fuel25} credits.`;
  }
  if (service === 'repair') {
    if (ship.hull >= SHIP.hullMax) return 'Hull already at full strength.';
    if (ship.credits < PRICES.repair10) return 'Not enough credits for repairs.';
    ship.credits -= PRICES.repair10;
    ship.hull = Math.min(SHIP.hullMax, ship.hull + 10);
    return `+10 hull — ${PRICES.repair10} credits.`;
  }
  if (service === 'sell') {
    if (ship.cargo.length === 0) return 'Hold is empty — nothing to sell.';
    const value = ship.cargo.reduce((s, item) => s + item.credits, 0);
    ship.credits += value;
    ship.cargo = [];
    addLog(state, clock, `Sold the hold at ${port.name} for ${value} credits.`);
    return `Sold everything — +${value} credits.`;
  }
  return '';
}

function flash(scan, clock, text) {
  scan.message = text;
  scan.messageAt = clock.minutes;
}

// The mission clock. Minutes only ever move forward.
export function newClock() {
  return { minutes: 0 };
}

export function clockDay(clock) {
  return Math.floor(clock.minutes / 1440) + 1;
}

export function clockText(clock) {
  const day = clockDay(clock);
  const mins = Math.floor(clock.minutes % 1440);
  const hour = Math.floor(mins / 60);
  const min = mins % 60;
  return `DAY ${day} · ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

// End conditions, checked every frame while playing.
export function checkEnding(state, ship, clock, scan) {
  const totalMin = TOTAL_DAYS * 1440;
  if (clock.minutes >= totalMin) {
    return { over: true, won: false, title: 'THE GATE SEALS', text: 'Dawn of Day 7. Kestrel Gate seals behind you — the Reach keeps its last secrets.' };
  }
  if (ship.hull <= 0) {
    return { over: true, won: false, title: 'WRECKED', text: 'The Kestrel breaks apart among the rocks. The Reach does not send rescue.' };
  }
  if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 8 && !scan.dockedAt) {
    return { over: true, won: false, title: 'ADRIFT', text: 'Fuel gone, drift spent. The Kestrel hangs silent in the dark between worlds.' };
  }
  if (chartedCount(state) >= WORLDS.length && scan.dockedAt === 'gate') {
    return { over: true, won: true, title: 'CHART COMPLETE', text: 'All seven beacons charted, and the Kestrel home before the gate seals. The Veil Reach is yours, Mara.' };
  }
  return { over: false, won: false, title: '', text: '' };
}

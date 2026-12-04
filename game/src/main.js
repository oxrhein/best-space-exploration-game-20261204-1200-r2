// main.js — the game loop, the phases, the mission clock and the end
// conditions. It wires input, ship, scan and render together and nothing
// else: every system lives in its own file.

import { MIN_PER_SEC, SHIP, STAR } from './config.js';
import { addLog, chartedCount, nearestRock, newWorldState, visibleWorlds } from './world.js';
import { autopilotStep, burn, driftStep, hitRock, newShip } from './ship.js';
import {
  buyService, checkEnding, clockDay, dock, newClock, newScanState,
  nearestDockable, startScan, undock, updateScan,
} from './scan.js';
import { attachInput, clearPressed, isDown, newInput, wasPressed } from './input.js';
import { applyShot } from './shots.js';
import {
  ensureAudio, newAudio, playAlarm, playDiscovery, playDock, playHit,
  playScanPing, setThrustSound,
} from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const g = {
  ctx,
  view: { w: window.innerWidth, h: window.innerHeight },
  state: newWorldState(),
  ship: newShip(),
  scan: newScanState(),
  clock: newClock(),
  input: newInput(),
  audio: newAudio(),
  phase: 'title',      // title | play | docked | over
  paused: false,
  mapOpen: false,
  cam: { x: 0, y: 0 },
  time: 0,
  ending: null,
  dockMessage: '',
  shotFrozen: false,
  lastRockHitAt: -10,
  lastAlarmAt: -10,
};

function resize() {
  g.view.w = window.innerWidth;
  g.view.h = window.innerHeight;
  canvas.width = window.innerWidth * window.devicePixelRatio;
  canvas.height = window.innerHeight * window.devicePixelRatio;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resize);
resize();
attachInput(g.input, canvas);

// A screenshot scene (?shot=cover|scan|relic|gate) sets a fixed moment.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(g, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  g.time += dt;
  step(dt);
  render(g);
  clearPressed(g.input);
  requestAnimationFrame(frame);
}

function step(dt) {
  const input = g.input;
  if (wasPressed(input, 'm')) {
    ensureAudio(g.audio);
    g.audio.muted = !g.audio.muted;
    if (g.audio.muted) setThrustSound(g.audio, false);
  }
  if (g.phase === 'title') {
    if (wasPressed(input, 'Enter', ' ')) {
      ensureAudio(g.audio);
      g.phase = 'play';
      addLog(g.state, g.clock, 'Departed Kestrel Gate. Six days, seven beacons.');
    }
    return;
  }
  if (g.phase === 'over') {
    if (wasPressed(input, 'r')) restart();
    return;
  }
  // Playing or docked.
  if (wasPressed(input, 'p')) g.paused = !g.paused;
  if (g.paused) {
    if (wasPressed(input, 'r')) restart();
    return;
  }
  if (wasPressed(input, 'm')) g.mapOpen = !g.mapOpen;
  if (g.mapOpen) {
    if (g.input.mouse.clicked) g.mapOpen = false;
    return;
  }
  if (g.phase === 'docked') {
    if (wasPressed(input, 'e')) {
      undock(g.scan);
      g.phase = 'play';
      g.dockMessage = '';
      playDock(g.audio);
    } else if (wasPressed(input, '1')) g.dockMessage = buyService(g.scan, g.state, g.ship, g.clock, 'fuel');
    else if (wasPressed(input, '2')) g.dockMessage = buyService(g.scan, g.state, g.ship, g.clock, 'repair');
    else if (wasPressed(input, '3')) g.dockMessage = buyService(g.scan, g.state, g.ship, g.clock, 'sell');
    tickClock(dt);
    return;
  }

  // --- playing ---
  const ship = g.ship;
  ship.thrusting = false;
  const flyingAuto = autopilotStep(ship, dt);
  if (!flyingAuto) {
    if (isDown(input, 'a', 'ArrowLeft')) ship.angle -= SHIP.turn * dt;
    if (isDown(input, 'd', 'ArrowRight')) ship.angle += SHIP.turn * dt;
    if (isDown(input, 'w', 'ArrowUp') && ship.fuel > 0) {
      burn(ship, dt, SHIP.fuelBurn);
    }
    if (isDown(input, 's', 'ArrowDown')) {
      // Brake: bleed velocity without turning.
      ship.vx *= Math.pow(0.05, dt);
      ship.vy *= Math.pow(0.05, dt);
    }
  }
  // Any manual thrust key takes the ship back from the autopilot.
  if (isDown(input, 'w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight')) {
    ship.autopilot = null;
  }
  setThrustSound(g.audio, ship.thrusting);
  driftStep(ship, dt);

  // Click a world: the autopilot flies there.
  if (input.mouse.clicked) {
    const click = input.mouse.clicked;
    const wx = click.x - g.view.w / 2 + g.cam.x;
    const wy = click.y - g.view.h / 2 + g.cam.y;
    for (const world of visibleWorlds(g.state)) {
      if (Math.hypot(world.x - wx, world.y - wy) < world.radius + 40) {
        ship.autopilot = { x: world.x, y: world.y, name: world.name };
        break;
      }
    }
  }

  // Veyla's flare ring cooks the hull of any ship that flies too close.
  const starDist = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  ship.heatWarn = starDist < STAR.warn;
  if (starDist < STAR.flare) {
    ship.hull = Math.max(0, ship.hull - STAR.heat * dt);
    if (g.time - g.lastAlarmAt > 2) {
      g.lastAlarmAt = g.time;
      playAlarm(g.audio);
    }
  }

  // Rocks: one hit per second at most, so a belt pass hurts but never
  // insta-kills a ship that clips a single stone.
  const hit = nearestRock(g.state, ship.x, ship.y, 26);
  if (hit && g.time - g.lastRockHitAt > 1) {
    g.lastRockHitAt = g.time;
    hitRock(ship, hit.rock);
    playHit(g.audio);
  }

  // Scanning.
  if (wasPressed(input, ' ')) {
    startScan(g.scan, g.state, ship, g.clock);
    if (g.scan.active) playScanPing(g.audio);
  }
  const foundBefore = Object.keys(g.state.charted).length;
  updateScan(g.scan, g.state, ship, g.clock, dt);
  if (Object.keys(g.state.charted).length > foundBefore) playDiscovery(g.audio);
  // A scan result fades from the screen after a few game-hours.
  if (g.scan.result && g.clock.minutes - g.scan.resultAt > 240) g.scan.result = null;

  // Docking.
  if (wasPressed(input, 'e')) {
    const port = nearestDockable(g.state, ship);
    if (port) {
      dock(g.scan, g.state, ship, g.clock);
      g.phase = 'docked';
      g.dockMessage = '';
      playDock(g.audio);
    }
  }

  tickClock(dt);

  // End of the run?
  const ending = checkEnding(g.state, ship, g.clock, g.scan);
  if (ending.over) {
    g.ending = ending;
    g.phase = 'over';
    setThrustSound(g.audio, false);
  }
}

function tickClock(dt) {
  if (!g.shotFrozen) g.clock.minutes += MIN_PER_SEC * dt;
}

function restart() {
  g.state = newWorldState();
  g.ship = newShip();
  g.scan = newScanState();
  g.clock = newClock();
  g.phase = 'title';
  g.paused = false;
  g.mapOpen = false;
  g.ending = null;
  g.dockMessage = '';
  g.shotFrozen = false;
  g.lastRockHitAt = -10;
  g.lastAlarmAt = -10;
}

// Keep the status line honest for screen readers.
const status = document.getElementById('status');
setInterval(() => {
  if (!status) return;
  status.textContent = `Day ${clockDay(g.clock)}, beacons ${chartedCount(g.state)} of 7, fuel ${Math.ceil(g.ship.fuel)}, hull ${Math.ceil(g.ship.hull)}.`;
}, 2000);

requestAnimationFrame(frame);

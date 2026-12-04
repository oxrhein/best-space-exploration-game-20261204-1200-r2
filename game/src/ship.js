// ship.js — Newtonian thrust and drift, fuel, hull and the autopilot that
// flies a clicked course. The ship never stops on its own: cut thrust and
// it keeps drifting, which is the whole route-planning game.

import { SHIP, WORLD_H, WORLD_W } from './config.js';

export function newShip() {
  return {
    x: SHIP.startX, y: SHIP.startY,
    vx: 0, vy: 0,
    angle: SHIP.startAngle,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    credits: 40,
    cargo: [],          // finds carried, each { name, credits }
    thrusting: false,
    autopilot: null,    // { x, y, name } or null
    heatWarn: false,
  };
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Steer toward a point: turn the nose, burn while the nose is roughly on
// target, and brake once close. Returns true while the autopilot is flying.
export function autopilotStep(ship, dt) {
  const target = ship.autopilot;
  if (!target) return false;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 110) {
    // Arrived: kill the drift so the ship hangs still beside the world.
    ship.vx *= Math.pow(0.02, dt);
    ship.vy *= Math.pow(0.02, dt);
    if (speedOf(ship) < 12) {
      ship.vx = 0; ship.vy = 0;
      ship.autopilot = null;
    }
    return true;
  }
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-SHIP.turn * dt, Math.min(SHIP.turn * dt, diff));
  ship.angle += turn;
  // Burn only while pointed at the target, and ease off as we close in so
  // the ship does not overshoot and slingshot past the world.
  const closing = speedOf(ship) < 260 || dist > 500;
  if (Math.abs(diff) < 0.5 && closing && ship.fuel > 0) {
    burn(ship, dt, SHIP.autoBurn);
  }
  return true;
}

export function burn(ship, dt, rate) {
  const use = Math.min(ship.fuel, rate * dt);
  ship.fuel -= use;
  const accel = SHIP.thrust * (use / (rate * dt || 1));
  ship.vx += Math.cos(ship.angle) * accel * dt;
  ship.vy += Math.sin(ship.angle) * accel * dt;
  ship.thrusting = use > 0;
  return use > 0;
}

export function driftStep(ship, dt) {
  // A whisper of drag so a ship never coasts forever, and a hard speed cap.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = speedOf(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has edges: bounce softly off them instead of flying away.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

// Bounce off a rock: lose hull, take a knock, and shove the rock aside.
export function hitRock(ship, rock) {
  ship.hull = Math.max(0, ship.hull - SHIP.rockHit);
  const dx = ship.x - rock.x;
  const dy = ship.y - rock.y;
  const d = Math.hypot(dx, dy) || 1;
  const push = 160;
  ship.vx += (dx / d) * push;
  ship.vy += (dy / d) * push;
  rock.x -= (dx / d) * 14;
  rock.y -= (dy / d) * 14;
}

export function cargoValue(ship) {
  return ship.cargo.reduce((sum, item) => sum + item.credits, 0);
}

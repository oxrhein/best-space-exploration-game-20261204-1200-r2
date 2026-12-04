// render.js — everything the player sees: the starfield, Veyla and its flare
// ring, the seven worlds, the Kestrel, the HUD, the discovery log, the
// minimap, and the title / docked / map / ending screens. All art is drawn
// in code; the game ships no image files at all.

import { SCAN, STAR, STORY, WORLD_H, WORLD_W } from './config.js';
import { chartedCount, visibleWorlds } from './world.js';
import { cargoValue, speedOf } from './ship.js';
import { clockText, nearestDockable, nearestScannable } from './scan.js';

// The camera follows the ship and never shows past the edge of the Reach.
function cameraFor(g) {
  const vw = g.view.w;
  const vh = g.view.h;
  const x = Math.max(vw / 2, Math.min(WORLD_W - vw / 2, g.ship.x));
  const y = Math.max(vh / 2, Math.min(WORLD_H - vh / 2, g.ship.y));
  return { x, y };
}

export function render(g) {
  const ctx = g.ctx;
  const vw = g.view.w;
  const vh = g.view.h;
  g.cam = cameraFor(g);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, vw, vh);
  const ox = vw / 2 - g.cam.x;
  const oy = vh / 2 - g.cam.y;
  drawStarfield(ctx, g, ox, oy);
  drawBelts(ctx, g, ox, oy);
  drawStar(ctx, g, ox, oy);
  for (const world of visibleWorlds(g.state)) drawWorld(ctx, g, world, ox, oy);
  drawAutopilot(ctx, g, ox, oy);
  drawShip(ctx, g, ox, oy);
  if (g.phase === 'play' || g.phase === 'docked') {
    drawHud(ctx, g);
    drawLog(ctx, g);
    drawMinimap(ctx, g);
    drawHint(ctx, g);
    if (g.scan.result) drawScanResult(ctx, g);
    if (g.phase === 'docked') drawDockMenu(ctx, g);
    if (g.mapOpen) drawSystemMap(ctx, g);
    if (g.paused) drawCentered(ctx, vw, vh, 'PAUSED', 'P — resume · R — restart');
  }
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'over') drawEnding(ctx, g);
}

function toScreen(g, x, y) {
  return { x: x + g.view.w / 2 - g.cam.x, y: y + g.view.h / 2 - g.cam.y };
}

function onScreen(g, x, y, margin) {
  const p = toScreen(g, x, y);
  return p.x > -margin && p.x < g.view.w + margin && p.y > -margin && p.y < g.view.h + margin;
}

// ---- background ----

function drawStarfield(ctx, g, ox, oy) {
  for (const layer of g.state.starfield) {
    const px = -g.cam.x * layer.depth + g.view.w / 2;
    const py = -g.cam.y * layer.depth + g.view.h / 2;
    for (const s of layer.stars) {
      const x = ((s.x * layer.depth + px) % (WORLD_W * layer.depth + 400) + WORLD_W * layer.depth + 400) % (WORLD_W * layer.depth + 400) - 200;
      const y = ((s.y * layer.depth + py) % (WORLD_H * layer.depth + 400) + WORLD_H * layer.depth + 400) % (WORLD_H * layer.depth + 400) - 200;
      if (x < -4 || x > g.view.w + 4 || y < -4 || y > g.view.h + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(g.time * 1.4 + s.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawBelts(ctx, g, ox, oy) {
  for (const belt of g.state.belts) {
    for (const rock of belt.rocks) {
      if (!onScreen(g, rock.x, rock.y, 30)) continue;
      const p = toScreen(g, rock.x, rock.y);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(rock.spin * g.time * 0.2);
      ctx.fillStyle = `rgba(${140 * rock.shade | 0},${130 * rock.shade | 0},${120 * rock.shade | 0},0.95)`;
      ctx.beginPath();
      ctx.moveTo(-rock.r, -rock.r * 0.4);
      ctx.lineTo(-rock.r * 0.3, -rock.r);
      ctx.lineTo(rock.r, -rock.r * 0.5);
      ctx.lineTo(rock.r * 0.7, rock.r * 0.7);
      ctx.lineTo(-rock.r * 0.6, rock.r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawStar(ctx, g, ox, oy) {
  const star = g.state.star;
  if (!onScreen(g, star.x, star.y, 500)) return;
  const p = toScreen(g, star.x, star.y);
  const glow = ctx.createRadialGradient(p.x, p.y, star.radius * 0.4, p.x, p.y, star.flare * 1.9);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(0.35, 'rgba(255,150,60,0.28)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.flare * 1.9, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - 30, p.y - 30, 10, p.x, p.y, star.radius);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.55, '#ffc46b');
  body.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  // The flare ring: a dashed circle that marks where the heat starts.
  ctx.strokeStyle = 'rgba(255,120,50,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.flare, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'VEYLA', p.x, p.y - star.radius - 14, '#ffb36b', 13);
}

// ---- worlds ----

function drawWorld(ctx, g, world, ox, oy) {
  if (!onScreen(g, world.x, world.y, world.radius + 120)) return;
  const p = toScreen(g, world.x, world.y);
  const r = world.radius;
  const charted = !!g.state.charted[world.id];
  // Soft halo so every world reads as a place from a distance.
  const halo = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * 2.1);
  halo.addColorStop(0, world.color + '30');
  halo.addColorStop(1, world.color + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  if (world.kind === 'nebula') {
    // The Shroud is a cloud, not a rock: layered translucent blobs.
    for (let i = 0; i < 5; i++) {
      const a = g.time * 0.12 + (i * Math.PI * 2) / 5;
      const cx = p.x + Math.cos(a) * r * 0.45;
      const cy = p.y + Math.sin(a) * r * 0.45;
      const puff = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 0.85);
      puff.addColorStop(0, 'rgba(182,120,232,0.5)');
      puff.addColorStop(1, 'rgba(182,120,232,0)');
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,16,70,0.85)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, world.color);
    body.addColorStop(1, world.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Surface character per kind: cracks, waves, craters, docks.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    if (world.kind === 'lava') {
      ctx.strokeStyle = 'rgba(255,220,120,0.8)';
      for (let i = 0; i < 4; i++) {
        const a = 0.6 + i * 1.5 + Math.sin(g.time + i) * 0.08;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (0.35 + i * 0.14), a, a + 1.1);
        ctx.stroke();
      }
    } else if (world.kind === 'ocean') {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(p.x, p.y - r * 0.2 + i * r * 0.25, r * 0.55, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (world.kind === 'moon') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (const [cx, cy, cr] of [[-0.3, -0.2, 0.16], [0.25, 0.1, 0.2], [0.05, 0.35, 0.12]]) {
        ctx.beginPath();
        ctx.arc(p.x + cx * r, p.y + cy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (world.ring) {
      ctx.strokeStyle = 'rgba(200,220,240,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.45, r * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (world.kind === 'station' || world.kind === 'depot') {
      ctx.fillStyle = '#e8f4ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#123';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(world.kind === 'station' ? 'GATE' : 'FUEL', p.x, p.y + 4);
    }
    if (world.kind === 'hidden') {
      ctx.strokeStyle = 'rgba(255,233,168,0.9)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + g.time * 0.15;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r * 1.15, p.y + Math.sin(a) * r * 1.15);
        ctx.lineTo(p.x + Math.cos(a) * r * 1.45, p.y + Math.sin(a) * r * 1.45);
        ctx.stroke();
      }
    }
  }

  label(ctx, world.name.toUpperCase(), p.x, p.y + r + 20, '#dfe9f5', 13);
  if (charted) label(ctx, '◆ CHARTED', p.x, p.y + r + 38, '#7fe0a8', 11);
  else if (world.kind === 'hidden') label(ctx, '? UNKNOWN SIGNAL', p.x, p.y + r + 38, '#ffe9a8', 11);

  // Scan range: a faint circle while the ship is close enough to listen.
  const d = Math.hypot(world.x - g.ship.x, world.y - g.ship.y) - r;
  const range = world.id === 'shroud' ? SCAN.shroudRange : SCAN.range;
  if (d < range && !g.scan.dockedAt) {
    ctx.strokeStyle = 'rgba(127,224,168,0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function label(ctx, text, x, y, color, size) {
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---- the ship ----

function drawShip(ctx, g, ox, oy) {
  const ship = g.ship;
  const p = toScreen(g, ship.x, ship.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(g.time * 40) * 5;
    const flame = ctx.createLinearGradient(-10, 0, -10 - flick - 12, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - flick - 12, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // The Kestrel: a long dart hull with a gold stripe, readable at a glance.
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#5a6b80';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(-4, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fd0ff';
  ctx.beginPath();
  ctx.arc(4, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scan in progress: a closing ring around the ship and the target.
  if (g.scan.active) {
    const prog = g.scan.active.progress;
    const w = g.scan.active.world;
    const wp = toScreen(g, w.x, w.y);
    ctx.strokeStyle = `rgba(127,224,168,${0.35 + prog * 0.6})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(wp.x, wp.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26 + (1 - prog) * 26, 0, Math.PI * 2);
    ctx.stroke();
    label(ctx, `SCANNING ${w.name.toUpperCase()}… ${Math.round(prog * 100)}%`, p.x, p.y - 34, '#7fe0a8', 12);
  }
}

function drawAutopilot(ctx, g, ox, oy) {
  const target = g.ship.autopilot;
  if (!target) return;
  const from = toScreen(g, g.ship.x, g.ship.y);
  const to = toScreen(g, target.x, target.y);
  ctx.strokeStyle = 'rgba(143,208,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, `AUTOPILOT → ${target.name.toUpperCase()}`, to.x, to.y - 24, '#8fd0ff', 11);
}

// ---- HUD ----

function bar(ctx, x, y, w, h, frac, color, labelText, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(labelText, x + 6, y + h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 6, y + h - 5);
}

function drawHud(ctx, g) {
  const ship = g.ship;
  const vw = g.view.w;
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  ctx.fillRect(0, 0, vw, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(vw, 64);
  ctx.stroke();

  bar(ctx, 14, 12, 210, 20, ship.fuel / 100, ship.fuel < 25 ? '#ff5a4e' : '#ffb64c', 'FUEL', `${Math.ceil(ship.fuel)}`);
  bar(ctx, 14, 38, 210, 20, ship.hull / 100, ship.hull < 30 ? '#ff5a4e' : '#7fe0a8', 'HULL', `${Math.ceil(ship.hull)}`);

  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8b64c';
  ctx.fillText(`◈ ${ship.credits} CR`, 240, 27);
  ctx.fillStyle = '#dfe9f5';
  ctx.fillText(`SPEED ${Math.round(speedOf(ship))}`, 240, 50);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(clockText(g.clock), vw / 2, 28);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('gate seals at dawn of Day 7', vw / 2, 48);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe0a8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`BEACONS ${chartedCount(g.state)} / 7`, vw - 16, 28);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '12px monospace';
  ctx.fillText(`CARGO ${g.ship.cargo.length} · worth ${cargoValue(g.ship)} CR`, vw - 16, 48);

  if (ship.heatWarn) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff7a4e';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('⚠ VEYLA FLARE — TOO CLOSE, HULL BURNING', vw / 2, 86);
  }
}

function drawLog(ctx, g) {
  const vw = g.view.w;
  const x = vw - 300;
  const y = 76;
  const rows = Math.max(g.state.log.length, 2);
  ctx.fillStyle = 'rgba(4,8,18,0.66)';
  ctx.fillRect(x, y, 284, 24 + rows * 20 + 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.strokeRect(x, y, 284, 24 + rows * 20 + 8);
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8b64c';
  ctx.fillText('— DISCOVERY LOG —', x + 10, y + 17);
  ctx.font = '11px monospace';
  g.state.log.forEach((entry, i) => {
    const yy = y + 40 + i * 20;
    ctx.fillStyle = '#8fd0ff';
    ctx.fillText(`D${entry.day} ${String(entry.hour).padStart(2, '0')}:${String(entry.min).padStart(2, '0')}`, x + 10, yy);
    ctx.fillStyle = '#dfe9f5';
    // The panel is 284 wide and the timestamp takes 64: 29 characters fit.
    const text = entry.text.length > 29 ? entry.text.slice(0, 29) + '…' : entry.text;
    ctx.fillText(text, x + 74, yy);
  });
  if (g.state.log.length === 0) {
    ctx.fillStyle = '#9fb4cc';
    ctx.font = '11px monospace';
    ctx.fillText('No discoveries yet.', x + 10, y + 40);
    ctx.fillText('Fly to a world and press SPACE.', x + 10, y + 58);
  }
}

function drawMinimap(ctx, g) {
  const w = 190;
  const h = 124;
  const x = g.view.w - w - 16;
  const y = g.view.h - h - 16;
  ctx.fillStyle = 'rgba(4,8,18,0.66)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.strokeRect(x, y, w, h);
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(x + STAR.x * sx, y + STAR.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const world of visibleWorlds(g.state)) {
    ctx.fillStyle = g.state.charted[world.id] ? '#7fe0a8' : world.color;
    ctx.beginPath();
    ctx.arc(x + world.x * sx, y + world.y * sy, world.kind === 'nebula' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + g.ship.x * sx, y + g.ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x + g.cam.x * sx - (g.view.w / 2) * sx, y + g.cam.y * sy - (g.view.h / 2) * sy, g.view.w * sx, g.view.h * sy);
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('VEIL REACH — M for map', x + 4, y - 6);
}

function drawHint(ctx, g) {
  const vw = g.view.w;
  const vh = g.view.h;
  let hint = 'WASD thrust · SPACE scan · E dock · click a world to autopilot · M map · P pause';
  const near = nearestScannable(g.state, g.ship);
  const port = nearestDockable(g.state, g.ship);
  if (g.phase === 'docked') hint = 'Docked — 1 fuel · 2 repair · 3 sell everything · E undock';
  else if (g.scan.active) hint = `Scanning ${g.scan.active.world.name}… hold position`;
  else if (port) hint = `In docking range of ${port.name} — press E to dock`;
  else if (near) hint = `In scan range of ${near.name} — press SPACE to scan`;
  else if (g.ship.autopilot) hint = `Autopilot flying to ${g.ship.autopilot.name} — any thrust key takes over`;
  else if (g.scan.message && g.clock.minutes - g.scan.messageAt < 6) hint = g.scan.message;
  ctx.font = '13px monospace';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(4,8,18,0.66)';
  ctx.fillRect(vw / 2 - tw / 2 - 12, vh - 34, tw + 24, 24);
  ctx.fillStyle = '#dfe9f5';
  ctx.fillText(hint, vw / 2, vh - 17);
}

function drawScanResult(ctx, g) {
  const result = g.scan.result;
  const vw = g.view.w;
  const w = 460;
  const x = vw / 2 - w / 2;
  const y = 84;
  // Wrap the find text first: the panel grows to fit it, so the credit line
  // never overlaps the last line of the description.
  ctx.font = '13px monospace';
  const lines = wrapLines(ctx, result.find.text, w - 28);
  const h = 34 + lines.length * 18 + 28;
  ctx.fillStyle = 'rgba(4,10,20,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = result.fresh ? '#7fe0a8' : '#8fd0ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = result.fresh ? '#7fe0a8' : '#8fd0ff';
  ctx.fillText(result.fresh ? `◆ BEACON CHARTED — ${result.world.name.toUpperCase()}` : `SURVEY — ${result.world.name.toUpperCase()}`, x + 14, y + 24);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#dfe9f5';
  lines.forEach((line, i) => ctx.fillText(line, x + 14, y + 46 + i * 18));
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#e8b64c';
  ctx.fillText(result.find.credits > 0 ? `+ ${result.find.name} — worth ${result.find.credits} CR in the hold` : result.find.name, x + 14, y + h - 12);
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  wrapLines(ctx, text, maxW).forEach((line, i) => ctx.fillText(line, x, y + i * lineH));
}

// ---- screens ----

function drawCentered(ctx, vw, vh, title, sub) {
  ctx.fillStyle = 'rgba(2,4,10,0.6)';
  ctx.fillRect(0, 0, vw, vh);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(title, vw / 2, vh / 2 - 8);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText(sub, vw / 2, vh / 2 + 24);
}

function drawTitle(ctx, g) {
  const vw = g.view.w;
  const vh = g.view.h;
  ctx.fillStyle = 'rgba(2,4,12,0.62)';
  ctx.fillRect(0, 0, vw, vh);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('THE VEIL REACH · A SURVEY IN SIX DAYS', vw / 2, vh / 2 - 118);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(STORY.title, vw / 2, vh / 2 - 72);
  ctx.fillStyle = '#c9d8ea';
  ctx.font = '16px monospace';
  ctx.fillText(STORY.tagline, vw / 2, vh / 2 - 40);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#9fb4cc';
  wrapCentered(ctx, STORY.brief, vw / 2, vh / 2 - 8, 760, 20);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = '13px monospace';
  ctx.fillText('WASD / arrows — thrust · SPACE — scan a world · E — dock at a port', vw / 2, vh / 2 + 62);
  ctx.fillText('Click a world — autopilot · 1 / 2 / 3 docked — fuel · repair · sell · M — map', vw / 2, vh / 2 + 86);
  ctx.fillStyle = '#7fe0a8';
  ctx.font = 'bold 16px monospace';
  const blink = 0.65 + 0.35 * Math.sin(g.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('— PRESS ENTER TO LAUNCH —', vw / 2, vh / 2 + 128);
  ctx.globalAlpha = 1;
}

function wrapCentered(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
}

function drawDockMenu(ctx, g) {
  const vw = g.view.w;
  const vh = g.view.h;
  const w = 480;
  const h = 250;
  const x = vw / 2 - w / 2;
  const y = vh / 2 - h / 2;
  ctx.fillStyle = 'rgba(4,10,20,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8fd0ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const portName = g.scan.dockedAt === 'gate' ? 'KESTREL GATE' : 'RUST ANCHORAGE';
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText(`DOCKED — ${portName}`, x + 20, y + 34);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('The clock keeps running. The gate seals at dawn of Day 7.', x + 20, y + 58);
  const rows = [
    ['[1]', 'Buy 25 fuel', '15 CR', `Fuel ${Math.ceil(g.ship.fuel)} / 100`],
    ['[2]', 'Repair 10 hull', '10 CR', `Hull ${Math.ceil(g.ship.hull)} / 100`],
    ['[3]', 'Sell everything in the hold', '', `Hold worth ${cargoValue(g.ship)} CR`],
  ];
  rows.forEach((row, i) => {
    const ry = y + 92 + i * 40;
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(row[0], x + 20, ry);
    ctx.fillStyle = '#dfe9f5';
    ctx.fillText(row[1], x + 56, ry);
    ctx.fillStyle = '#e8b64c';
    ctx.textAlign = 'right';
    ctx.fillText(row[2], x + w - 20, ry);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb4cc';
    ctx.font = '12px monospace';
    ctx.fillText(row[3], x + 56, ry + 16);
    ctx.font = '14px monospace';
  });
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '13px monospace';
  ctx.fillText('E — undock · Credits ' + g.ship.credits + ' CR', x + 20, y + h - 18);
  if (g.dockMessage) {
    ctx.fillStyle = '#7fe0a8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(g.dockMessage, x + 20, y + h - 44);
  }
}

function drawSystemMap(ctx, g) {
  const vw = g.view.w;
  const vh = g.view.h;
  ctx.fillStyle = 'rgba(2,4,10,0.82)';
  ctx.fillRect(0, 0, vw, vh);
  const mw = Math.min(900, vw - 120);
  const mh = (mw / WORLD_W) * WORLD_H;
  const mx = (vw - mw) / 2;
  const my = (vh - mh) / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.strokeRect(mx, my, mw, mh);
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText('SYSTEM MAP — THE VEIL REACH', mx, my - 12);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(mx + STAR.x * (mw / WORLD_W), my + STAR.y * (mh / WORLD_H), 10, 0, Math.PI * 2);
  ctx.fill();
  for (const world of visibleWorlds(g.state)) {
    const wx = mx + world.x * (mw / WORLD_W);
    const wy = my + world.y * (mh / WORLD_H);
    ctx.fillStyle = g.state.charted[world.id] ? '#7fe0a8' : world.color;
    ctx.beginPath();
    ctx.arc(wx, wy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px monospace';
    ctx.fillStyle = '#dfe9f5';
    ctx.fillText(world.name + (g.state.charted[world.id] ? ' ◆' : ''), wx + 12, wy + 4);
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(mx + g.ship.x * (mw / WORLD_W), my + g.ship.y * (mh / WORLD_H), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '13px monospace';
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('M / click — close the map', mx, my + mh + 22);
}

function drawEnding(ctx, g) {
  const vw = g.view.w;
  const vh = g.view.h;
  ctx.fillStyle = g.ending.won ? 'rgba(4,20,12,0.78)' : 'rgba(20,4,6,0.78)';
  ctx.fillRect(0, 0, vw, vh);
  ctx.textAlign = 'center';
  ctx.fillStyle = g.ending.won ? '#7fe0a8' : '#ff7a6e';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(g.ending.title, vw / 2, vh / 2 - 56);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = '15px monospace';
  wrapCentered(ctx, g.ending.text, vw / 2, vh / 2 - 16, 720, 22);
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`Beacons charted ${chartedCount(g.state)} / 7 · ${clockText(g.clock)}`, vw / 2, vh / 2 + 52);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '14px monospace';
  ctx.fillText('R — fly the Reach again', vw / 2, vh / 2 + 86);
}

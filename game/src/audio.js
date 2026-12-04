// audio.js — every sound is synthesised in code with WebAudio: no audio
// files, no network. A scan ping, a discovery chime, a dock clunk and the
// low wash of the engines while the ship burns.

export function newAudio() {
  return { ctx: null, muted: false, thrustNodes: null };
}

// Created on the first user gesture, since browsers block audio before one.
export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function playScanPing(audio) {
  tone(audio, 880, 0.25, 'sine', 0.12, 1320);
}

export function playDiscovery(audio) {
  tone(audio, 523, 0.4, 'sine', 0.14);
  setTimeout(() => tone(audio, 784, 0.5, 'sine', 0.14), 120);
  setTimeout(() => tone(audio, 1046, 0.7, 'sine', 0.12), 260);
}

export function playDock(audio) {
  tone(audio, 180, 0.25, 'triangle', 0.16, 90);
}

export function playHit(audio) {
  tone(audio, 140, 0.3, 'sawtooth', 0.14, 60);
}

export function playAlarm(audio) {
  tone(audio, 440, 0.2, 'square', 0.07, 330);
}

export function setThrustSound(audio, on) {
  if (!audio.ctx || audio.muted) return;
  if (on && !audio.thrustNodes) {
    const ctx = audio.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    gain.gain.value = 0.045;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    audio.thrustNodes = { osc, gain };
  } else if (!on && audio.thrustNodes) {
    try { audio.thrustNodes.osc.stop(); } catch { /* already stopped */ }
    audio.thrustNodes = null;
  }
}

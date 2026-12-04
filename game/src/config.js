// config.js — tuning, the named worlds of the Veil Reach, prices and the story.
// Every number the game balances on lives here so the other files stay small.

export const WORLD_W = 5200;
export const WORLD_H = 3400;

// The mission clock: one real second is MIN_PER_SEC game minutes, so six
// days last about half an hour of play. Dawn of day 7 seals Kestrel Gate.
export const MIN_PER_SEC = 4;
export const DAY_MIN = 1440;
export const TOTAL_DAYS = 6;

// The star Veyla burns anything that flies inside its flare ring.
export const STAR = { x: 2600, y: 1700, radius: 150, flare: 330, warn: 430, heat: 7 };

// The ship's numbers.
export const SHIP = {
  startX: 760, startY: 760, startAngle: -Math.PI / 2,
  thrust: 300, turn: 3.4, drag: 0.10, maxSpeed: 430,
  fuelMax: 100, fuelBurn: 1.5, autoBurn: 0.9,
  hullMax: 100, rockHit: 9,
};

// Scanning: range in world units, seconds a scan takes, and the close range
// the Shroud demands before its sensors stop eating the signal.
export const SCAN = { range: 280, seconds: 1.4, shroudRange: 190 };

// Docking: how close you must be, and the prices at the two ports.
export const DOCK_RANGE = 120;
export const PRICES = {
  fuel25: 15,      // credits for 25 fuel
  repair10: 10,    // credits for 10 hull
  dataCredit: 12,  // credits per extra survey sweep sold
};

// The seven beacons of the Veil Reach. Each world hides two finds: the first
// scan charts its beacon, the second scan brings home a deeper survey.
export const WORLDS = [
  {
    id: 'gate', name: 'Kestrel Gate', kind: 'station', x: 700, y: 700, radius: 46,
    color: '#8fd0ff', dark: '#274b66', ring: true,
    blurb: 'Home station. Sell survey data here, buy fuel and hull plates.',
    finds: [
      { name: 'Gate manifest', credits: 0, text: 'Kestrel Gate logs your departure: six days, seven beacons, one way home.' },
      { name: 'Dockyard survey', credits: 18, text: 'Old spacers at the dock swap stories for a clean survey of the Gate ring.' },
    ],
  },
  {
    id: 'emberfall', name: 'Emberfall', kind: 'lava', x: 1560, y: 520, radius: 54,
    color: '#ff7a3c', dark: '#7a2408', ring: false,
    blurb: 'A lava world. Helium-3 vents crackle across its night side.',
    finds: [
      { name: 'Helium-3 vents', credits: 60, text: 'Helium-3 vents hiss out of Emberfall’s cracks — the Reach’s richest fuel stock.' },
      { name: 'Magma flow map', credits: 25, text: 'A second sweep maps the magma flows: the vents migrate with the tides of fire.' },
    ],
  },
  {
    id: 'tidewater', name: 'Tidewater', kind: 'ocean', x: 3420, y: 620, radius: 62,
    color: '#3fb7d9', dark: '#0d3a4d', ring: false,
    blurb: 'An ocean world. Something big sank here, and it is still broadcasting.',
    finds: [
      { name: 'Sunken salvage field', credits: 45, text: 'A salvage field sleeps under Tidewater’s shallows — a freighter that never made the Gate.' },
      { name: 'Deep sonar contact', credits: 30, text: 'Sonar catches a second contact, deeper and older than the freighter.' },
    ],
  },
  {
    id: 'hollow', name: 'Hollow Moon', kind: 'moon', x: 4320, y: 1480, radius: 40,
    color: '#c9c2b4', dark: '#5c564a', ring: false,
    blurb: 'A dead moon with a door in it. The door is open a crack.',
    finds: [
      { name: 'Star Chart Fragment', credits: 120, text: 'Inside the Hollow Moon: a Star Chart Fragment. It redraws the map — a seventh beacon burns north of Veyla.' },
      { name: 'Moon vault survey', credits: 35, text: 'The vault behind the door holds star charts older than the Gate itself.' },
    ],
  },
  {
    id: 'shroud', name: 'The Shroud', kind: 'nebula', x: 3820, y: 2620, radius: 92,
    color: '#b678e8', dark: '#3d1f5c', ring: false,
    blurb: 'A nebula that eats sensors. Fly in close, or see nothing at all.',
    finds: [
      { name: 'Shroud anomaly', credits: 80, text: 'Inside the Shroud, the sensors finally bite: an anomaly that hums in a key no instrument knows.' },
      { name: 'Nebula core sample', credits: 28, text: 'A core sample from the Shroud’s heart: dust that remembers being a star.' },
    ],
  },
  {
    id: 'anchorage', name: 'Rust Anchorage', kind: 'depot', x: 1180, y: 2620, radius: 48,
    color: '#e0a458', dark: '#6b4423', ring: true,
    blurb: 'A fuel depot run by old spacers. Fuel is cheaper here than at the Gate.',
    finds: [
      { name: 'Anchorage ledger', credits: 22, text: 'The Anchorage ledger lists every ship that ever refuelled here — and the ones that never came back.' },
      { name: 'Spacer star chart', credits: 20, text: 'An old spacer trades you a hand-drawn chart of the belts, marked with safe gaps.' },
    ],
  },
  {
    id: 'firstlight', name: 'The First Light', kind: 'hidden', x: 2600, y: 330, radius: 44,
    color: '#ffe9a8', dark: '#8a6d1f', ring: true, hidden: true,
    blurb: 'Hidden until the Star Chart Fragment reveals it. The seventh beacon.',
    finds: [
      { name: 'The First Light', credits: 150, text: 'The First Light: a beacon older than the Reach, still burning, still waiting for a ship to find it.' },
      { name: 'Beacon harmonics', credits: 40, text: 'The beacon hums in harmony with all six others — the Reach was charted once before, long ago.' },
    ],
  },
];

// Two asteroid belts sit on the direct routes. Rocks drift slowly.
export const BELTS = [
  { cx: 1150, cy: 1150, rx: 520, ry: 270, count: 90, seed: 11 },
  { cx: 3900, cy: 1650, rx: 430, ry: 300, count: 80, seed: 23 },
];

export const STORY = {
  pilot: 'Mara Ivers',
  ship: 'SS Kestrel',
  title: 'SIX DAYS TO KESTREL GATE',
  tagline: 'Pilot Mara Ivers charts the Veil Reach before the gate seals at dawn.',
  brief: 'Seven beacons. Six days. One ship. Chart every beacon of the Veil Reach and bring the Kestrel home before dawn of Day 7 — or end adrift, wrecked, or locked out when the gate seals.',
};

// A tiny deterministic random generator so screenshot scenes repeat exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

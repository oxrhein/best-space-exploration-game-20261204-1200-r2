// input.js — keyboard and mouse. WASD/arrows thrust, SPACE scans, E docks,
// click flies the autopilot, M opens the system map, P pauses, R restarts.

export function newInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: null },
    pressed: new Set(),   // keys pressed since the last frame was read
  };
}

export function attachInput(input, canvas) {
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    input.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  };
  const up = (e) => {
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clicked = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });
  window.addEventListener('blur', () => input.keys.clear());
}

export function isDown(input, ...names) {
  return names.some((n) => input.keys.has(n));
}

export function wasPressed(input, ...names) {
  return names.some((n) => input.pressed.has(n));
}

export function clearPressed(input) {
  input.pressed.clear();
  input.mouse.clicked = null;
}

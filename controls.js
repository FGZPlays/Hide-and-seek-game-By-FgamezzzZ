// ═══════════════════════════════════════════
//  game/controls.js – Input + Pointer Lock
// ═══════════════════════════════════════════

export const keys = {
  w: false, a: false, s: false, d: false,
  shift: false, c: false, e: false,
  space: false,
};

export const mouse = {
  dx: 0, dy: 0,
  sensitivity: 0.0018,
};

let pointerLocked = false;
let canvas = null;
let _crouchToggled = false;
let _ePressed = false;

export function isPointerLocked() { return pointerLocked; }

export function initControls(gameCanvas) {
  canvas = gameCanvas;

  // ── Pointer lock ──────────────────────────
  canvas.addEventListener('click', () => {
    if (!pointerLocked) canvas.requestPointerLock();
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === canvas;
    const prompt = document.getElementById('lock-prompt');
    if (prompt) prompt.classList.toggle('locked', pointerLocked);
  });

  document.addEventListener('pointerlockerror', () => {
    console.warn('Pointer lock failed');
  });

  // ── Mouse look ───────────────────────────
  document.addEventListener('mousemove', (e) => {
    if (!pointerLocked) return;
    mouse.dx += e.movementX;
    mouse.dy += e.movementY;
  });

  // ── Keyboard ─────────────────────────────
  document.addEventListener('keydown', (e) => {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp':    keys.w = true; break;
      case 'KeyA': case 'ArrowLeft':  keys.a = true; break;
      case 'KeyS': case 'ArrowDown':  keys.s = true; break;
      case 'KeyD': case 'ArrowRight': keys.d = true; break;
      case 'ShiftLeft': case 'ShiftRight': keys.shift = true; break;
      case 'Space': keys.space = true; break;
      case 'KeyC':
        if (!_crouchToggled) { keys.c = !keys.c; _crouchToggled = true; }
        break;
      case 'KeyE':
        if (!_ePressed) { keys.e = true; _ePressed = true; }
        break;
      case 'Escape':
        if (pointerLocked) document.exitPointerLock();
        break;
    }
  });

  document.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp':    keys.w = false; break;
      case 'KeyA': case 'ArrowLeft':  keys.a = false; break;
      case 'KeyS': case 'ArrowDown':  keys.s = false; break;
      case 'KeyD': case 'ArrowRight': keys.d = false; break;
      case 'ShiftLeft': case 'ShiftRight': keys.shift = false; break;
      case 'Space': keys.space = false; break;
      case 'KeyC': _crouchToggled = false; break;
      case 'KeyE': keys.e = false; _ePressed = false; break;
    }
  });
}

/** Call once per frame to consume accumulated mouse delta */
export function consumeMouseDelta() {
  const dx = mouse.dx;
  const dy = mouse.dy;
  mouse.dx = 0;
  mouse.dy = 0;
  return { dx, dy };
}

/** Call once per frame to check then clear E press */
export function consumeEPress() {
  const pressed = keys.e;
  keys.e = false;
  return pressed;
}

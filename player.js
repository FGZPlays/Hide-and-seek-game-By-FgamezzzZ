// ═══════════════════════════════════════════
//  game/player.js – Local FPS player
// ═══════════════════════════════════════════

import { gameState } from './state.js';
import { keys, consumeMouseDelta, isPointerLocked } from './controls.js';
import { resolveCollisions } from './physics.js';

const WALK_SPEED   = 5.0;
const SPRINT_SPEED = 8.5;
const CROUCH_SPEED = 2.5;
const STAND_EYE_H  = 1.65;
const CROUCH_EYE_H = 0.85;
const MAX_PITCH    = Math.PI / 2.5;
const SENSITIVITY  = 0.0018;

let isCrouching = false;
let currentEyeH = STAND_EYE_H;
let pitch = 0;   // vertical camera angle (rotX)

export function initPlayer(camera) {
  // Spawn position
  gameState.position = { x: 0, y: 0, z: 5 };
  camera.position.set(0, STAND_EYE_H, 5);
  pitch = 0;
}

export function updatePlayer(camera, delta) {
  if (gameState.isCaught) return;

  // ── Mouse look ─────────────────────────────
  if (isPointerLocked()) {
    const { dx, dy } = consumeMouseDelta();

    gameState.rotY -= dx * SENSITIVITY;
    pitch -= dy * SENSITIVITY;
    pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
    gameState.rotX = pitch;
  }

  // ── Crouch toggle ──────────────────────────
  isCrouching = keys.c;

  const targetEyeH = isCrouching ? CROUCH_EYE_H : STAND_EYE_H;
  currentEyeH += (targetEyeH - currentEyeH) * Math.min(1, delta * 10);

  // ── Movement ───────────────────────────────
  const speed = isCrouching ? CROUCH_SPEED
              : keys.shift   ? SPRINT_SPEED
              : WALK_SPEED;

  const sin = Math.sin(gameState.rotY);
  const cos = Math.cos(gameState.rotY);

  let mx = 0, mz = 0;
  if (keys.w) { mx -= sin; mz -= cos; }
  if (keys.s) { mx += sin; mz += cos; }
  if (keys.a) { mx -= cos; mz += sin; }
  if (keys.d) { mx += cos; mz -= sin; }

  const len = Math.sqrt(mx * mx + mz * mz);
  if (len > 0) { mx /= len; mz /= len; }

  let desired = {
    x: gameState.position.x + mx * speed * delta,
    y: 0,   // floor-locked
    z: gameState.position.z + mz * speed * delta,
  };

  // ── Collision ──────────────────────────────
  const resolved = resolveCollisions(
    { x: desired.x, y: currentEyeH, z: desired.z },
    gameState.collidables
  );

  gameState.position.x = resolved.x;
  gameState.position.z = resolved.z;

  // Clamp to map bounds
  gameState.position.x = Math.max(-29.5, Math.min(29.5, gameState.position.x));
  gameState.position.z = Math.max(-29.5, Math.min(29.5, gameState.position.z));

  // ── Apply to camera ────────────────────────
  camera.position.set(gameState.position.x, currentEyeH, gameState.position.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = gameState.rotY;
  camera.rotation.x = pitch;
}

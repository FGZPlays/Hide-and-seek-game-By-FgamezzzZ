// ═══════════════════════════════════════════
//  game/state.js  – Shared mutable game state
// ═══════════════════════════════════════════

export const gameState = {
  // ── Identity ─────────────────────────────
  playerId: crypto.randomUUID(),
  username: '',
  role: null,          // 'seeker' | 'hider'
  color: null,         // hex string

  // ── Room ─────────────────────────────────
  roomId: null,
  roomCode: null,
  isHost: false,

  // ── Phase ────────────────────────────────
  phase: 'lobby',      // 'lobby'|'hiding'|'seeking'|'ended'
  timeRemaining: 0,
  hidingDuration: 30,
  seekingDuration: 180,

  // ── Players map  { id -> playerData } ────
  players: {},

  // ── Local player physics ──────────────────
  position: { x: 0, y: 1.7, z: 0 },
  rotY: 0,
  rotX: 0,
  isCaught: false,
  isAlive: true,

  // ── Three.js objects (set by scene.js) ───
  scene: null,
  camera: null,
  renderer: null,

  // ── Collidables (set by map.js) ───────────
  collidables: [],

  // ── Remote player meshes { id -> group } ──
  remotePlayerMeshes: {},

  // ── UI callbacks (set by ui modules) ─────
  onPhaseChange: null,
  onTimerTick: null,
  onPlayerCaught: null,
  onGameEnd: null,
};

// Colour palette for players
export const PLAYER_COLORS = [
  '#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff',
  '#ff6fc8', '#ff9f1c', '#a8dadc', '#e76f51',
];

export function assignColor(index) {
  return PLAYER_COLORS[index % PLAYER_COLORS.length];
}

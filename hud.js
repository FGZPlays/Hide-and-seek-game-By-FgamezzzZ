// ═══════════════════════════════════════════
//  hud.js – In-game HUD updates
// ═══════════════════════════════════════════

import { gameState } from './state.js';

export function updateHUD() {
  _updateRoleBadge();
  _updateTimer();
  _updateHidersCount();
}

function _updateRoleBadge() {
  const el = document.getElementById('role-badge');
  if (!el) return;
  if (gameState.role === 'seeker') {
    el.textContent = '👁 SEEKER';
    el.className = 'badge-seeker';
  } else {
    el.textContent = '🙈 HIDER';
    el.className = 'badge-hider';
  }
}

function _updateTimer() {
  const el = document.getElementById('timer-display');
  if (!el) return;
  const t = Math.max(0, Math.ceil(gameState.timeRemaining));
  const m = Math.floor(t / 60);
  const s = t % 60;
  el.textContent = `${m}:${s.toString().padStart(2, '0')}`;

  if (t <= 10) {
    el.style.color = '#ff4757';
    el.classList.add('pulsing');
  } else {
    el.style.color = '';
    el.classList.remove('pulsing');
  }
}

function _updateHidersCount() {
  const el = document.getElementById('hiders-count');
  if (!el) return;
  const hiders = Object.values(gameState.players).filter(p => p.role === 'hider');
  const remaining = hiders.filter(p => !p.isCaught).length;
  const total = hiders.length;
  el.textContent = `🙈 ${remaining}/${total} remaining`;
}

export function setPhaseOverlay(phase) {
  const overlay = document.getElementById('phase-overlay');
  const label   = document.getElementById('phase-label');
  const sub     = document.getElementById('phase-sub');

  if (phase === 'hiding') {
    if (gameState.role === 'seeker') {
      overlay?.classList.remove('hidden');
      if (label) label.textContent = '🙈 HIDING PHASE';
      if (sub) sub.textContent = 'Hiders are finding spots…';
      _runPhaseCountdown(gameState.hidingDuration, () => {
        overlay?.classList.add('hidden');
      });
    } else {
      overlay?.classList.add('hidden');
    }
    gameState.timeRemaining = gameState.hidingDuration;
  } else if (phase === 'seeking') {
    overlay?.classList.add('hidden');
    gameState.timeRemaining = gameState.seekingDuration;
  }
}

function _runPhaseCountdown(seconds, onDone) {
  const el = document.getElementById('phase-countdown');
  let t = seconds;
  if (el) el.textContent = t;

  const iv = setInterval(() => {
    t--;
    if (el) el.textContent = Math.max(0, t);
    if (t <= 0) { clearInterval(iv); onDone(); }
  }, 1000);
}

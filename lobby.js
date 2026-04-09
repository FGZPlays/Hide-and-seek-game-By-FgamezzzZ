// ═══════════════════════════════════════════
//  lobby.js – Lobby screen logic
// ═══════════════════════════════════════════

import { createRoom, joinRoom, startGame } from './rooms.js';
import { hostStartGame } from './sync.js';
import { gameState } from './state.js';

let _gameStarted = false;

export function initLobbyUI() {
  const createBtn  = document.getElementById('create-room-btn');
  const joinBtn    = document.getElementById('join-room-btn');
  const startBtn   = document.getElementById('start-game-btn');
  const copyBtn    = document.getElementById('copy-code-btn');
  const usernameEl = document.getElementById('username-input');
  const codeEl     = document.getElementById('room-code-input');
  const errorEl    = document.getElementById('lobby-error');

  function showError(msg) {
    if (!errorEl) return;
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
    setTimeout(() => errorEl.classList.add('hidden'), 4000);
  }

  function getUsername() {
    const v = usernameEl?.value?.trim();
    if (!v) { showError('Please enter a username'); return null; }
    if (v.length < 2) { showError('Username must be at least 2 characters'); return null; }
    return v;
  }

  createBtn?.addEventListener('click', async () => {
    const username = getUsername();
    if (!username) return;
    setLoading(createBtn, true);
    try {
      const code = await createRoom(username);
      showRoomPanel(code);
    } catch (err) {
      console.error(err);
      showError('Failed to create room: ' + err.message);
    } finally {
      setLoading(createBtn, false);
    }
  });

  joinBtn?.addEventListener('click', async () => {
    const username = getUsername();
    if (!username) return;
    const code = codeEl?.value?.trim().toUpperCase();
    if (!code || code.length !== 6) { showError('Enter a valid 6-character room code'); return; }
    setLoading(joinBtn, true);
    try {
      await joinRoom(username, code);
      showRoomPanel(code);
    } catch (err) {
      console.error(err);
      showError(err.message || 'Failed to join room');
    } finally {
      setLoading(joinBtn, false);
    }
  });

  copyBtn?.addEventListener('click', () => {
    const code = document.getElementById('room-code-display')?.textContent;
    if (code) navigator.clipboard?.writeText(code);
    copyBtn.textContent = '✅';
    setTimeout(() => { copyBtn.textContent = '📋'; }, 1500);
  });

  startBtn?.addEventListener('click', async () => {
    const players = Object.values(gameState.players);
    if (players.length < 2) { showError('Need at least 2 players to start'); return; }

    setLoading(startBtn, true);
    try {
      await startGame();
      hostStartGame();
      transitionToGame();
    } catch (err) {
      console.error(err);
      showError('Failed to start game');
      setLoading(startBtn, false);
    }
  });
}

function showRoomPanel(code) {
  document.getElementById('setup-panel')?.classList.add('hidden');
  document.getElementById('room-panel')?.classList.remove('hidden');

  const codeDisplay = document.getElementById('room-code-display');
  if (codeDisplay) codeDisplay.textContent = code;

  if (gameState.isHost) {
    document.getElementById('start-game-btn')?.classList.remove('hidden');
    const waitMsg = document.getElementById('lobby-status-msg');
    if (waitMsg) waitMsg.textContent = 'Share the code to invite friends. You are the Seeker.';
  }
}

export function refreshLobbyPlayerList(players) {
  const list = document.getElementById('player-list-lobby');
  if (!list) return;

  list.innerHTML = '';
  players.forEach(p => {
    const div = document.createElement('div');
    div.className = 'player-entry fade-in';
    div.innerHTML = `
      <div class="player-dot" style="background:${p.color}"></div>
      <div class="player-name">${escHtml(p.username)}</div>
      <div class="player-role-badge ${p.role === 'seeker' ? 'role-seeker' : p.role === 'hider' ? 'role-hider' : 'role-waiting'}">
        ${p.role === 'seeker' ? '👁 Seeker' : p.role === 'hider' ? '🙈 Hider' : '…'}
      </div>
    `;
    list.appendChild(div);
  });

  if (gameState.isHost) {
    const startBtn = document.getElementById('start-game-btn');
    if (startBtn) startBtn.disabled = players.length < 2;
  }
}

export function onGameStart(phase) {
  if (_gameStarted) return;
  _gameStarted = true;
  transitionToGame();
}

function transitionToGame() {
  document.getElementById('lobby-screen')?.classList.add('hidden');
  document.getElementById('game-screen')?.classList.remove('hidden');

  import('./scene.js').then(m => {
    m.initScene();
    import('./hud.js').then(h => h.setPhaseOverlay(gameState.phase));
  });
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  btn.textContent = loading ? '…' : btn.dataset.label ?? btn.textContent;
}

function escHtml(str) {
  return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

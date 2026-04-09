// ═══════════════════════════════════════════
//  endscreen.js – End screen
// ═══════════════════════════════════════════

import { gameState } from './state.js';
import { resetRoom, endRoom } from './rooms.js';
import { stopLoop } from './scene.js';

export async function showEndScreen(winner) {
  if (gameState.phase === 'ended' && document.getElementById('end-screen')?.classList.contains('hidden') === false) return;

  gameState.phase = 'ended';

  try { await endRoom(); } catch (_) {}

  stopLoop();

  const iconEl  = document.getElementById('end-icon');
  const titleEl = document.getElementById('end-title');
  const listEl  = document.getElementById('end-player-list');

  if (winner === 'seeker') {
    if (iconEl)  iconEl.textContent  = '👁';
    if (titleEl) { titleEl.textContent = 'Seeker Wins!'; titleEl.style.color = '#ff4757'; }
  } else {
    if (iconEl)  iconEl.textContent  = '🏃';
    if (titleEl) { titleEl.textContent = 'Hiders Escape!'; titleEl.style.color = '#2ed573'; }
  }

  if (listEl) {
    listEl.innerHTML = '';
    for (const [id, p] of Object.entries(gameState.players)) {
      const row = document.createElement('div');
      row.className = 'end-player-row fade-in';

      let statusClass, statusText;
      if (p.role === 'seeker') {
        statusClass = 'status-seeker'; statusText = winner === 'seeker' ? '🏆 Won' : '😔 Lost';
      } else if (p.isCaught) {
        statusClass = 'status-caught'; statusText = '👁 Caught';
      } else {
        statusClass = 'status-escaped'; statusText = '🏃 Escaped';
      }

      row.innerHTML = `
        <div class="player-dot" style="background:${p.color}"></div>
        <div class="player-name">${escHtml(p.username)}${id === gameState.playerId ? ' <span style="color:var(--muted);font-weight:400">(you)</span>' : ''}</div>
        <div class="end-player-status ${statusClass}">${statusText}</div>
      `;
      listEl.appendChild(row);
    }
  }

  const playAgainBtn = document.getElementById('play-again-btn');
  if (playAgainBtn) {
    playAgainBtn.classList.toggle('hidden', !gameState.isHost);
    playAgainBtn.disabled = false;
  }

  document.getElementById('game-screen')?.classList.add('hidden');
  document.getElementById('end-screen')?.classList.remove('hidden');

  document.getElementById('play-again-btn')?.addEventListener('click', async () => {
    playAgainBtn && (playAgainBtn.disabled = true);
    try {
      await resetRoom();
      location.reload();
    } catch (e) {
      console.error(e);
    }
  }, { once: true });

  document.getElementById('back-lobby-btn')?.addEventListener('click', () => {
    location.reload();
  }, { once: true });
}

function escHtml(str) {
  return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

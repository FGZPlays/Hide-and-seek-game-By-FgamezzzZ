// ═══════════════════════════════════════════
//  sync.js – Realtime position + event broadcast
// ═══════════════════════════════════════════

import { supabase } from './client.js';
import { gameState } from './state.js';
import { upsertRemotePlayer, removeRemotePlayer } from './remotePlayer.js';

let channel = null;

export function joinRealtimeChannel(roomCode) {
  if (channel) supabase.removeChannel(channel);

  channel = supabase.channel(`room:${roomCode}`, {
    config: { broadcast: { self: false } },
  });

  channel.on('broadcast', { event: 'pos' }, ({ payload }) => {
    if (payload.id === gameState.playerId) return;

    if (!gameState.players[payload.id]) {
      gameState.players[payload.id] = {};
    }
    gameState.players[payload.id].position = {
      x: payload.x, y: payload.y, z: payload.z,
    };
    gameState.players[payload.id].rotY = payload.rotY;

    upsertRemotePlayer(payload.id, {
      ...gameState.players[payload.id],
      x: payload.x, y: payload.y, z: payload.z,
      rotY: payload.rotY,
    });
  });

  channel.on('broadcast', { event: 'game_event' }, ({ payload }) => {
    handleGameEvent(payload);
  });

  channel.on('presence', { event: 'leave' }, ({ leftPresences }) => {
    leftPresences.forEach(p => {
      removeRemotePlayer(p.id);
      delete gameState.players[p.id];
    });
  });

  channel.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      await channel.track({ id: gameState.playerId });
    }
  });
}

export function broadcastPosition() {
  if (!channel) return;
  channel.send({
    type: 'broadcast',
    event: 'pos',
    payload: {
      id:   gameState.playerId,
      x:    gameState.position.x,
      y:    gameState.position.y,
      z:    gameState.position.z,
      rotY: gameState.rotY,
    },
  });
}

export function broadcastEvent(type, data = {}) {
  if (!channel) return;
  channel.send({
    type: 'broadcast',
    event: 'game_event',
    payload: { type, ...data },
  });
}

export async function broadcastTag(targetId) {
  if (gameState.role !== 'seeker') return;

  const { markCaught } = await import('./rooms.js');
  await markCaught(targetId);

  if (gameState.players[targetId]) {
    gameState.players[targetId].isCaught = true;
  }

  broadcastEvent('player_caught', { targetId });
  checkAllCaught();
}

function checkAllCaught() {
  const hiders = Object.entries(gameState.players)
    .filter(([, p]) => p.role === 'hider');
  const allCaught = hiders.every(([, p]) => p.isCaught);

  if (allCaught) {
    broadcastEvent('game_end', { winner: 'seeker' });
    handleGameEnd('seeker');
  }
}

async function handleGameEvent(payload) {
  const { type } = payload;

  if (type === 'game_start') {
    const { onGameStart } = await import('./lobby.js');
    if (onGameStart) onGameStart('hiding');
  }

  if (type === 'player_caught') {
    const { targetId } = payload;
    if (gameState.players[targetId]) {
      gameState.players[targetId].isCaught = true;
    }

    if (targetId === gameState.playerId) {
      gameState.isCaught = true;
      document.getElementById('caught-overlay')?.classList.remove('hidden');
    }

    const mesh = gameState.remotePlayerMeshes[targetId];
    if (mesh) {
      mesh.children.forEach(c => {
        if (c.isMesh && c.material) c.material.opacity = 0.35;
      });
      mesh.userData.isCaught = true;
    }
  }

  if (type === 'timer_end') {
    broadcastEvent('game_end', { winner: 'hiders' });
    handleGameEnd('hiders');
  }

  if (type === 'game_end') {
    handleGameEnd(payload.winner);
  }

  if (type === 'phase_change') {
    gameState.phase = payload.phase;
    gameState.timeRemaining = payload.timeRemaining;

    const { setPhaseOverlay } = await import('./hud.js');
    setPhaseOverlay(payload.phase);
  }
}

async function handleGameEnd(winner) {
  gameState.phase = 'ended';
  const { showEndScreen } = await import('./endscreen.js');
  showEndScreen(winner);
}

export function hostStartGame() {
  gameState.phase = 'hiding';
  gameState.timeRemaining = gameState.hidingDuration;

  broadcastEvent('game_start', {});

  let elapsed = 0;
  const interval = setInterval(() => {
    elapsed++;
    gameState.timeRemaining = gameState.hidingDuration - elapsed;
    if (elapsed >= gameState.hidingDuration) {
      clearInterval(interval);
      startSeekingPhase();
    }
  }, 1000);
}

function startSeekingPhase() {
  gameState.phase = 'seeking';
  gameState.timeRemaining = gameState.seekingDuration;

  broadcastEvent('phase_change', { phase: 'seeking', timeRemaining: gameState.seekingDuration });

  let elapsed = 0;
  const interval = setInterval(() => {
    elapsed++;
    gameState.timeRemaining = gameState.seekingDuration - elapsed;
    if (elapsed >= gameState.seekingDuration) {
      clearInterval(interval);
      broadcastEvent('timer_end', {});
      handleGameEnd('hiders');
    }
  }, 1000);
}

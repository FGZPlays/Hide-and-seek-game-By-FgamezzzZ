// ═══════════════════════════════════════════
//  rooms.js – Room creation, joining, and lobby subscriptions
//  (was supabase/lobby.js — renamed to avoid clash with ui lobby.js)
// ═══════════════════════════════════════════

import { supabase }                            from './client.js';
import { gameState, assignColor }              from './state.js';
import { refreshLobbyPlayerList, onGameStart } from './lobby.js';
import { joinRealtimeChannel }                 from './sync.js';

let _lobbyChannel = null;

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

async function _refreshPlayers(roomId) {
  const { data, error } = await supabase
    .from('room_players')
    .select('*')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true });

  if (error || !data) return;

  data.forEach(p => {
    gameState.players[p.player_id] = {
      username: p.username,
      color:    p.color,
      role:     p.role,
      isCaught: p.is_caught,
      position: gameState.players[p.player_id]?.position ?? { x: 0, y: 0, z: 0 },
    };
  });

  refreshLobbyPlayerList(
    data.map(p => ({
      id:       p.player_id,
      username: p.username,
      color:    p.color,
      role:     p.role,
      isCaught: p.is_caught,
    }))
  );
}

function _subscribeLobby(roomId) {
  if (_lobbyChannel) supabase.removeChannel(_lobbyChannel);

  _lobbyChannel = supabase
    .channel(`lobby:${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'room_players', filter: `room_id=eq.${roomId}` },
      () => _refreshPlayers(roomId)
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
      ({ new: room }) => {
        if (room.status === 'hiding' && gameState.phase === 'lobby') {
          gameState.phase = 'hiding';
          onGameStart('hiding');
        }
      }
    )
    .subscribe();
}

export async function createRoom(username) {
  gameState.username = username;

  const code = generateRoomCode();

  const { data: room, error: roomErr } = await supabase
    .from('rooms')
    .insert({ code, host_id: gameState.playerId, status: 'lobby' })
    .select()
    .single();

  if (roomErr) throw roomErr;

  gameState.roomId   = room.id;
  gameState.roomCode = code;
  gameState.isHost   = true;
  gameState.role     = 'seeker';
  gameState.color    = assignColor(0);

  const { error: playerErr } = await supabase
    .from('room_players')
    .insert({
      room_id:   room.id,
      player_id: gameState.playerId,
      username,
      color:     gameState.color,
      role:      'seeker',
      is_caught: false,
    });

  if (playerErr) throw playerErr;

  gameState.players[gameState.playerId] = {
    username,
    color:    gameState.color,
    role:     'seeker',
    isCaught: false,
    position: { x: 0, y: 0, z: 0 },
  };

  _subscribeLobby(room.id);
  joinRealtimeChannel(code);

  return code;
}

export async function joinRoom(username, code) {
  gameState.username = username;

  const { data: room, error: roomErr } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code)
    .eq('status', 'lobby')
    .single();

  if (roomErr || !room) throw new Error('Room not found or has already started');

  const { data: existing } = await supabase
    .from('room_players')
    .select('player_id, username, color, role, is_caught')
    .eq('room_id', room.id);

  const alreadyIn = (existing ?? []).some(p => p.player_id === gameState.playerId);
  const colorIdx  = alreadyIn ? 0 : (existing?.length ?? 0);
  const color     = assignColor(colorIdx);

  gameState.roomId   = room.id;
  gameState.roomCode = code;
  gameState.isHost   = false;
  gameState.role     = 'hider';
  gameState.color    = color;

  if (existing) {
    existing.forEach(p => {
      gameState.players[p.player_id] = {
        username: p.username,
        color:    p.color,
        role:     p.role,
        isCaught: p.is_caught,
        position: { x: 0, y: 0, z: 0 },
      };
    });
  }

  if (!alreadyIn) {
    const { error: insertErr } = await supabase
      .from('room_players')
      .insert({
        room_id:   room.id,
        player_id: gameState.playerId,
        username,
        color,
        role:      'hider',
        is_caught: false,
      });

    if (insertErr) throw insertErr;
  }

  gameState.players[gameState.playerId] = {
    username,
    color,
    role:     'hider',
    isCaught: false,
    position: { x: 0, y: 0, z: 0 },
  };

  _subscribeLobby(room.id);
  joinRealtimeChannel(code);
}

export async function startGame() {
  if (!gameState.roomId) throw new Error('No active room');

  const { error } = await supabase
    .from('rooms')
    .update({ status: 'hiding' })
    .eq('id', gameState.roomId);

  if (error) throw error;
  gameState.phase = 'hiding';
}

export async function resetRoom() {
  if (!gameState.roomId) return;
  await supabase.from('rooms').update({ status: 'lobby' }).eq('id', gameState.roomId);
  await supabase.from('room_players').update({ is_caught: false }).eq('room_id', gameState.roomId);
}

export async function endRoom() {
  if (!gameState.roomId) return;
  await supabase.from('rooms').update({ status: 'ended' }).eq('id', gameState.roomId);
}

export async function markCaught(targetPlayerId) {
  if (!gameState.roomId) return;
  const { error } = await supabase
    .from('room_players')
    .update({ is_caught: true })
    .eq('room_id', gameState.roomId)
    .eq('player_id', targetPlayerId);
  if (error) throw error;
}

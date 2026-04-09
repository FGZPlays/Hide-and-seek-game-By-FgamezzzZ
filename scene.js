// ═══════════════════════════════════════════
//  scene.js – Scene setup + game loop
// ═══════════════════════════════════════════

import { gameState } from './state.js';
import { initControls, consumeEPress } from './controls.js';
import { buildMap } from './map.js';
import { initPlayer, updatePlayer } from './player.js';
import { updateRemotePlayers } from './remotePlayer.js';
import { distSq } from './physics.js';
import { updateHUD, setPhaseOverlay } from './hud.js';
import { broadcastPosition } from './sync.js';

const THREE = window.THREE;

const TAG_RANGE_SQ = 2.8 * 2.8;
const BROADCAST_INTERVAL = 50;

let lastBroadcast = 0;
let animId = null;

export function initScene() {
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x0d0f14);
  gameState.renderer = renderer;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d0f14, 20, 55);
  gameState.scene = scene;

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 80);
  gameState.camera = camera;

  buildMap(scene, gameState.collidables);
  initPlayer(camera);
  initControls(canvas);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let lastTime = performance.now();

  function loop(now) {
    animId = requestAnimationFrame(loop);
    const delta = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    if (gameState.phase === 'hiding' || gameState.phase === 'seeking') {
      tick(delta, now);
    }
    renderer.render(scene, camera);
  }

  requestAnimationFrame(loop);
}

function tick(delta, now) {
  const phase = gameState.phase;

  const seekerBlind = (phase === 'hiding' && gameState.role === 'seeker');
  if (!seekerBlind) {
    updatePlayer(gameState.camera, delta);
  }

  if (now - lastBroadcast > BROADCAST_INTERVAL) {
    lastBroadcast = now;
    broadcastPosition();
  }

  updateRemotePlayers(delta);

  let nearTarget = null;
  if (phase === 'seeking' && gameState.role === 'seeker') {
    for (const [id, pData] of Object.entries(gameState.players)) {
      if (id === gameState.playerId) continue;
      if (pData.role !== 'hider') continue;
      if (pData.isCaught) continue;

      const d = distSq(gameState.position, pData.position || { x: 999, y: 999, z: 999 });
      if (d < TAG_RANGE_SQ) {
        nearTarget = id;
        break;
      }
    }
  }

  const prompt = document.getElementById('interact-prompt');
  if (prompt) prompt.classList.toggle('hidden', !nearTarget);

  if (nearTarget && consumeEPress()) {
    import('./sync.js').then(m => m.broadcastTag(nearTarget));
  }

  if (gameState.isHost && (phase === 'hiding' || phase === 'seeking')) {
    gameState.timeRemaining = Math.max(0, gameState.timeRemaining - delta);
    if (gameState.timeRemaining <= 0) {
      import('./sync.js').then(m => m.broadcastEvent('timer_end', {}));
    }
  }

  updateHUD();
}

export function stopLoop() {
  if (animId) { cancelAnimationFrame(animId); animId = null; }
}

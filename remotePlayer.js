// ═══════════════════════════════════════════
//  game/remotePlayer.js – Remote player capsules + labels
// ═══════════════════════════════════════════

import { gameState } from './state.js';

const THREE = window.THREE;
const LERP = 0.18; // interpolation speed (0-1 per frame is too fast; we use delta-adjusted)

/**
 * Create or update a remote player mesh.
 * Called when a player joins or we first see them in position updates.
 */
export function upsertRemotePlayer(playerId, data) {
  if (playerId === gameState.playerId) return; // skip self

  let group = gameState.remotePlayerMeshes[playerId];

  if (!group) {
    group = createCapsule(data.color || '#aaaaaa', data.username || '?');
    gameState.remotePlayerMeshes[playerId] = group;
    gameState.scene.add(group);
  }

  // Store target for interpolation
  group.userData.targetX = data.x ?? group.position.x;
  group.userData.targetY = data.y ?? 0;
  group.userData.targetZ = data.z ?? group.position.z;
  group.userData.targetRotY = data.rotY ?? group.rotation.y;
  group.userData.username = data.username;
  group.userData.role = data.role;
  group.userData.isCaught = data.isCaught || false;

  // Caught → make ghost-like
  group.children.forEach(child => {
    if (child.isMesh) {
      child.material.opacity = data.isCaught ? 0.35 : 1.0;
    }
  });
}

/** Remove a remote player when they disconnect */
export function removeRemotePlayer(playerId) {
  const group = gameState.remotePlayerMeshes[playerId];
  if (!group) return;
  gameState.scene.remove(group);
  delete gameState.remotePlayerMeshes[playerId];

  // Remove label
  const label = document.getElementById(`label-${playerId}`);
  if (label) label.remove();
}

/** Build a capsule group: cylinder body + sphere head */
function createCapsule(color, username) {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 1.0,
  });

  // Body (cylinder)
  const bodyGeo = new THREE.CylinderGeometry(0.3, 0.3, 1.2, 12);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.y = 0.6;
  body.castShadow = true;
  group.add(body);

  // Head (sphere)
  const headGeo = new THREE.SphereGeometry(0.32, 12, 8);
  const head = new THREE.Mesh(headGeo, mat.clone());
  head.position.y = 1.52;
  head.castShadow = true;
  group.add(head);

  // Eyes (darker spheres)
  const eyeMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
  [[-0.12, 0], [0.12, 0]].forEach(([ex, ez]) => {
    const eyeGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 1.54, -0.29);
    group.add(eye);
  });

  group.userData.username = username;
  group.userData.targetX = 0;
  group.userData.targetY = 0;
  group.userData.targetZ = 0;
  group.userData.targetRotY = 0;
  group.userData.isCaught = false;

  // HTML label
  const labelsDiv = document.getElementById('player-labels');
  if (labelsDiv) {
    const label = document.createElement('div');
    label.className = 'player-label';
    label.id = `label-${group.uuid}`; // will be replaced after we know the playerId
    label.textContent = username;
    labelsDiv.appendChild(label);
    group.userData.labelEl = label;
  }

  return group;
}

/** Interpolate all remote player positions toward their targets */
export function updateRemotePlayers(delta) {
  const camera = gameState.camera;
  if (!camera) return;

  const canvas = gameState.renderer?.domElement;
  const w = canvas?.clientWidth || window.innerWidth;
  const h = canvas?.clientHeight || window.innerHeight;

  const THREE = window.THREE;
  const projVec = new THREE.Vector3();
  const fac = 1 - Math.pow(1 - LERP, delta * 60);

  for (const [id, group] of Object.entries(gameState.remotePlayerMeshes)) {
    const ud = group.userData;

    // Lerp position
    group.position.x += (ud.targetX - group.position.x) * fac;
    group.position.z += (ud.targetZ - group.position.z) * fac;
    group.position.y += (ud.targetY - group.position.y) * fac;

    // Lerp rotation (simple)
    let dy = ud.targetRotY - group.rotation.y;
    while (dy > Math.PI)  dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    group.rotation.y += dy * fac;

    // Update label position
    if (ud.labelEl && camera) {
      projVec.set(group.position.x, group.position.y + 2.0, group.position.z);
      projVec.project(camera);

      if (projVec.z < 1) { // in front of camera
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        ud.labelEl.style.left = sx + 'px';
        ud.labelEl.style.top  = sy + 'px';
        ud.labelEl.style.display = '';
      } else {
        ud.labelEl.style.display = 'none';
      }
    }

    // Hiders hidden from hiders (seeker can always see)
    const isMeSeeker = gameState.role === 'seeker';
    const theyAreHider = ud.role === 'hider';

    if (theyAreHider && !isMeSeeker && !ud.isCaught) {
      group.visible = false;
      if (ud.labelEl) ud.labelEl.style.display = 'none';
    } else {
      group.visible = true;
    }
  }
}

/** Register a label against a known player ID (called after upsert) */
export function relabelPlayer(playerId, group) {
  const old = document.getElementById(`label-${group.uuid}`);
  if (old) { old.id = `label-${playerId}`; }
}

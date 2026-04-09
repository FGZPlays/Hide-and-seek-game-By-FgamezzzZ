// ═══════════════════════════════════════════
//  game/physics.js – AABB collision detection
// ═══════════════════════════════════════════

// Player half-extents
const PLAYER_HW = 0.3;   // half-width / half-depth
const PLAYER_HH = 0.9;   // half-height

/**
 * Returns axis-aligned bounding box for a Three.js mesh with BoxGeometry.
 * The mesh must have geometry.parameters.width/height/depth available
 * and correct world matrix.
 */
function getMeshAABB(mesh) {
  const THREE = window.THREE;
  const box = new THREE.Box3().setFromObject(mesh);
  return box;
}

/**
 * Given a desired new position, resolve AABB collisions against the
 * collidables array and return the corrected position.
 *
 * @param {{ x, y, z }} pos   desired position (centre of player)
 * @param {Array}       collidables  array of THREE.Mesh objects
 * @returns {{ x, y, z }}     corrected position
 */
export function resolveCollisions(pos, collidables) {
  const THREE = window.THREE;

  // Player box at new position
  const pMin = {
    x: pos.x - PLAYER_HW,
    y: pos.y - PLAYER_HH,
    z: pos.z - PLAYER_HW,
  };
  const pMax = {
    x: pos.x + PLAYER_HW,
    y: pos.y + PLAYER_HH,
    z: pos.z + PLAYER_HW,
  };

  let rx = pos.x, ry = pos.y, rz = pos.z;

  for (const mesh of collidables) {
    if (!mesh.visible) continue;

    const box = getMeshAABB(mesh);
    const wMin = box.min;
    const wMax = box.max;

    // AABB overlap test
    if (
      pMax.x <= wMin.x || pMin.x >= wMax.x ||
      pMax.y <= wMin.y || pMin.y >= wMax.y ||
      pMax.z <= wMin.z || pMin.z >= wMax.z
    ) continue;

    // Penetration depths on each axis
    const overlapX = Math.min(pMax.x - wMin.x, wMax.x - pMin.x);
    const overlapY = Math.min(pMax.y - wMin.y, wMax.y - pMin.y);
    const overlapZ = Math.min(pMax.z - wMin.z, wMax.z - pMin.z);

    // Resolve on the axis of smallest penetration
    if (overlapX <= overlapY && overlapX <= overlapZ) {
      rx += (pos.x < (wMin.x + wMax.x) / 2) ? -overlapX : overlapX;
      // recalc pMin/pMax.x
      pMin.x = rx - PLAYER_HW; pMax.x = rx + PLAYER_HW;
    } else if (overlapZ <= overlapX && overlapZ <= overlapY) {
      rz += (pos.z < (wMin.z + wMax.z) / 2) ? -overlapZ : overlapZ;
      pMin.z = rz - PLAYER_HW; pMax.z = rz + PLAYER_HW;
    } else {
      ry += (pos.y < (wMin.y + wMax.y) / 2) ? -overlapY : overlapY;
      pMin.y = ry - PLAYER_HH; pMax.y = ry + PLAYER_HH;
    }
  }

  return { x: rx, y: ry, z: rz };
}

/**
 * Returns distance squared between two positions.
 */
export function distSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

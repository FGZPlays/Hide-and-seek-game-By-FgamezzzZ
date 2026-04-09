// ═══════════════════════════════════════════
//  game/map.js – Procedural 3D map (BoxGeometry only)
// ═══════════════════════════════════════════

export function buildMap(scene, collidables) {
  const THREE = window.THREE;

  // ── Material palette ──────────────────────
  const mats = {
    floor:   new THREE.MeshLambertMaterial({ color: 0x2a2d3a }),
    ceiling: new THREE.MeshLambertMaterial({ color: 0x1e2028 }),
    wall:    new THREE.MeshLambertMaterial({ color: 0x3a3e52 }),
    wall2:   new THREE.MeshLambertMaterial({ color: 0x2e3245 }),
    crate:   new THREE.MeshLambertMaterial({ color: 0x7a5c3a }),
    pillar:  new THREE.MeshLambertMaterial({ color: 0x4a4e62 }),
    shelf:   new THREE.MeshLambertMaterial({ color: 0x5a4030 }),
    trim:    new THREE.MeshLambertMaterial({ color: 0x4a5080 }),
  };

  /** Helper: create a box mesh at position */
  function box(w, h, d, mat, x, y, z, collide = true) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (collide) collidables.push(mesh);
    return mesh;
  }

  // ════════════════════════════════════════
  //  GROUND & CEILING
  // ════════════════════════════════════════
  box(60, 0.2, 60, mats.floor,   0, -0.1, 0, false);
  box(60, 0.2, 60, mats.ceiling, 0,  5.1, 0, false);

  // ════════════════════════════════════════
  //  OUTER WALLS
  // ════════════════════════════════════════
  const WH = 5.2; // wall height
  // North / South
  box(60, WH, 0.5, mats.wall, 0, 2.5,  30);
  box(60, WH, 0.5, mats.wall, 0, 2.5, -30);
  // East / West
  box(0.5, WH, 60, mats.wall,  30, 2.5, 0);
  box(0.5, WH, 60, mats.wall, -30, 2.5, 0);

  // ════════════════════════════════════════
  //  INNER ROOMS (4 corner rooms)
  // ════════════════════════════════════════

  // Helper: room walls with a corridor opening
  function room(cx, cz, size, corridorSide) {
    const h = WH, t = 0.5, s = size;
    const x = cx, z = cz;
    // North wall
    if (corridorSide !== 'N') box(s, h, t, mats.wall2, x, 2.5, z - s/2);
    else {
      box((s - 3)/2, h, t, mats.wall2, x - (s/2) - (s-3)/4 + s/2 - 0.5, 2.5, z - s/2); // left chunk
      // opening in middle – no mesh
      box((s - 3)/2, h, t, mats.wall2, x + (s - 3)/4 + 1.5, 2.5, z - s/2); // right chunk
    }
    // South wall
    if (corridorSide !== 'S') box(s, h, t, mats.wall2, x, 2.5, z + s/2);
    else {
      box((s-3)/2, h, t, mats.wall2, x - (s-3)/4 - 1.5, 2.5, z + s/2);
      box((s-3)/2, h, t, mats.wall2, x + (s-3)/4 + 1.5, 2.5, z + s/2);
    }
    // West wall
    if (corridorSide !== 'W') box(t, h, s, mats.wall2, x - s/2, 2.5, z);
    else {
      box(t, h, (s-3)/2, mats.wall2, x - s/2, 2.5, z - (s-3)/4 - 1.5);
      box(t, h, (s-3)/2, mats.wall2, x - s/2, 2.5, z + (s-3)/4 + 1.5);
    }
    // East wall
    if (corridorSide !== 'E') box(t, h, s, mats.wall2, x + s/2, 2.5, z);
    else {
      box(t, h, (s-3)/2, mats.wall2, x + s/2, 2.5, z - (s-3)/4 - 1.5);
      box(t, h, (s-3)/2, mats.wall2, x + s/2, 2.5, z + (s-3)/4 + 1.5);
    }
  }

  // NW room – corridor opens East
  room(-18, -18, 14, 'E');
  // NE room – corridor opens West
  room( 18, -18, 14, 'W');
  // SW room – corridor opens East
  room(-18,  18, 14, 'E');
  // SE room – corridor opens West
  room( 18,  18, 14, 'W');

  // Centre divider walls (with gaps)
  // Horizontal divider (N-S split)
  box(9, WH, 0.5, mats.wall, -10, 2.5, 0);
  box(9, WH, 0.5, mats.wall,  10, 2.5, 0);
  // Vertical divider (E-W split)
  box(0.5, WH, 9, mats.wall, 0, 2.5, -10);
  box(0.5, WH, 9, mats.wall, 0, 2.5,  10);

  // ════════════════════════════════════════
  //  CRATES (scattered)
  // ════════════════════════════════════════
  const cratePositions = [
    [-18, 0.6, -18], [-15, 0.6, -22], [-21, 0.6, -15],
    [ 18, 0.6, -18], [ 21, 0.6, -15], [ 15, 0.6, -22],
    [-18, 0.6,  18], [-22, 0.6,  20], [-14, 0.6,  16],
    [ 18, 0.6,  18], [ 15, 0.6,  22], [ 22, 0.6,  14],
    [  4, 0.6,   4], [ -4, 0.6,  -4], [  4, 0.6,  -6],
    [ -2, 0.6,   7], [  8, 0.6,   0], [ -8, 0.6,  -1],
  ];
  cratePositions.forEach(([x, y, z]) => {
    const s = 0.8 + Math.random() * 0.5;
    box(s, s, s, mats.crate, x, y, z);
    // sometimes stack a second crate
    if (Math.random() > 0.6) box(s * 0.9, s * 0.9, s * 0.9, mats.crate, x + 0.05, y + s, z + 0.05);
  });

  // ════════════════════════════════════════
  //  PILLARS
  // ════════════════════════════════════════
  const pillarPositions = [
    [-8, -8], [8, -8], [-8, 8], [8, 8],
    [-20, 0], [20, 0], [0, -20], [0, 20],
  ];
  pillarPositions.forEach(([x, z]) => {
    box(0.8, 5.2, 0.8, mats.pillar, x, 2.5, z);
  });

  // ════════════════════════════════════════
  //  SHELVES (wall-mounted L-shapes)
  // ════════════════════════════════════════
  const shelves = [
    [-29, 1.5, -10, 4, 0.15, 0.4],
    [-29, 2.5, -10, 4, 0.15, 0.4],
    [ 29, 1.5,  10, 4, 0.15, 0.4],
    [ 29, 2.5,  10, 4, 0.15, 0.4],
    [-15, 1.5, -29, 0.4, 0.15, 4],
    [ 15, 2.5,  29, 0.4, 0.15, 4],
  ];
  shelves.forEach(([x, y, z, w, h, d]) => box(w, h, d, mats.shelf, x, y, z));

  // ════════════════════════════════════════
  //  LIGHTS
  // ════════════════════════════════════════
  const ambient = new THREE.AmbientLight(0x334466, 0.6);
  scene.add(ambient);

  function pointLight(x, y, z, color = 0xffeedd, intensity = 1.2, dist = 20) {
    const light = new THREE.PointLight(color, intensity, dist);
    light.position.set(x, y, z);
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512);
    scene.add(light);
  }

  pointLight(  0,  4.5,   0, 0xffeedd, 1.0, 25);
  pointLight(-18,  4.0, -18, 0xaaccff, 1.2, 18);
  pointLight( 18,  4.0, -18, 0xffddcc, 1.2, 18);
  pointLight(-18,  4.0,  18, 0xccffdd, 1.2, 18);
  pointLight( 18,  4.0,  18, 0xffccaa, 1.2, 18);

  // Floor trim strips (purely decorative, no collision)
  for (let i = -28; i <= 28; i += 14) {
    box(0.1, 0.2, 58, mats.trim, i, 0.11, 0, false);
  }
}

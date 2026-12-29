import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI = Math.PI,
  TAU = 2 * PI;
export const group = (parent, x = 0, y = 0, z = 0) => {
  const o = new T.Group();
  parent.add(o);
  if (parent.userData.compact) o.userData.compact = true;
  o.position.set(x, y, z);
  return o;
};
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  parent.add(o);
  o.receiveShadow = !m.transparent;
  o.castShadow = !m.transparent;
  return o;
}
export function batch(parent) {
  // Bake static geometry per material. Reuse these meshes for every copy of a piece.
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert(),
    buckets = new Map();
  parent.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g);
    o.geometry.dispose();
  });
  parent.clear();
  buckets.forEach((geos, m) => {
    const merged = mergeGeometries(geos);
    mesh(parent, merged, m);
    geos.forEach((g) => g.dispose());
  });
  return parent;
}
export function texture(size, paint, height = size) {
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = height;
  paint(cvs.getContext('2d'), size, height);
  const tex = new T.CanvasTexture(cvs);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function radial(stops) {
  return texture(128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, a] of stops) g.addColorStop(p, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
export const solid = (color, metalness = 0, roughness = 0.68, emissive = 0) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, emissive });
export const flat = (color, opacity = 1, params = {}) =>
  new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, ...params });
export const box = (p, m, w, h, d, x, y, z, r = 0) =>
  mesh(
    p,
    r && !p.userData.compact ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
export function ball(p, m, r, x, y, z, n = 20) {
  const compact = p.userData.compact;
  const across = compact ? Math.min(n, r < 0.07 ? 5 : 8) : n;
  return mesh(p, new T.SphereGeometry(r, across, Math.max(compact ? 3 : 6, (across / 1.5) | 0)), m, x, y, z);
}
export const cyl = (p, m, top, base, h, x, y, z, n = 32) =>
  mesh(p, new T.CylinderGeometry(top, base, h, p.userData.compact ? Math.min(n, 12) : n), m, x, y, z);
export function lathe(p, m, points, n = 40) {
  return mesh(
    p,
    new T.LatheGeometry(
      points.map(([x, y]) => new T.Vector2(x, y)),
      p.userData.compact ? Math.min(n, 12) : n,
    ),
    m,
  );
}
export function torus(p, m, r, t, x, y, z, n = 40) {
  const b = mesh(
    p,
    new T.TorusGeometry(r, t, p.userData.compact ? 4 : 8, p.userData.compact ? Math.min(n, 12) : n),
    m,
    x,
    y,
    z,
  );
  b.rotation.x = PI / 2;
  return b;
}
export function tube(p, m, r, points) {
  const path = new T.CatmullRomCurve3(points.map((x) => new T.Vector3(...x)));
  return mesh(
    p,
    new T.TubeGeometry(path, p.userData.compact ? 5 : 15, r, p.userData.compact ? 4 : 6, false),
    m,
  );
}
export function seedRandom(seed = 52) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const gold = solid(0xffb330, 0.48, 0.29, 0x2d0e00);
export const bronze = solid(0x9b531a, 0.38, 0.45);
export const ivory = solid(0xfff9e9, 0.09, 0.26, 0x150f0a);
const ink = solid(0x241d35, 0.28, 0.48),
  obsidian = solid(0x45394f, 0.42, 0.3),
  crimson = solid(0xad202a, 0.25, 0.3, 0x440003);
const fire = flat(0xff5533),
  midnight = solid(0x181728, 0.25, 0.3);
const blue = solid(0x214cbd, 0.23, 0.33),
  azure = solid(0x388cff, 0.15, 0.28, 0x043388);
const gems = {
  rook: solid(0x1062ee, 0.38, 0.18, 0x0045cc),
  bishop: solid(0x06c590, 0.35, 0.21, 0x00a854),
  knight: solid(0x8220d6, 0.32, 0.16, 0x7507c6),
  queen: solid(0xff8705, 0.33, 0.2, 0xee6100),
};

export function gem(p, material, x, y, z, r) {
  const b = mesh(p, new T.OctahedronGeometry(r * 1.35), gold, x, y, z);
  b.scale.set(0.86, 1.25, 0.5);
  const a = mesh(p, new T.OctahedronGeometry(r), material, x, y, z + r * 0.35);
  a.scale.set(0.86, 1.25, 0.64);
}
function battlements(p, m, r, y, h, n, width) {
  for (let i = 0; i < n; ++i) {
    const a = (TAU * (i + 0.5)) / n;
    const b = box(p, m, width, h, 0.12, Math.sin(a) * r, y + h * 0.45, Math.cos(a) * r, 0.018);
    b.rotation.y = a;
  }
}
function crown(p, m, y, r) {
  cyl(p, m, r * 0.87, r * 0.68, 0.13, 0, y, 0);
  torus(p, m, r * 0.72, 0.032, 0, y - 0.06, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU,
      s = Math.sin(a),
      c = Math.cos(a);
    const b = cyl(p, m, 0.016, r * 0.36, 0.225, s * r * 0.91, y + 0.14, c * r * 0.91, 5);
    b.rotation.order = 'YXZ';
    b.rotation.y = a;
    b.rotation.x = 0.39;
    ball(p, m, 0.039, s * r * 1.06, y + 0.244, c * r * 1.06, 12);
  }
  ball(p, ivory, r * 0.57, 0, y + 0.045, 0);
  ball(p, m, 0.063, 0, y + 0.235, 0);
}
// Smooth cross-sections over the horse's neck and jaw.
export function horse(p, m, trim, eye, crest = null) {
  const rings = [
    [0.255, 0.006, 0.29, 0.232],
    [0.33, 0.012, 0.27, 0.198],
    [0.45, 0.055, 0.215, 0.146],
    [0.58, 0.116, 0.164, 0.125],
    [0.7, 0.1, 0.176, 0.14],
    [0.795, 0.037, 0.21, 0.157],
    [0.885, -0.007, 0.215, 0.152],
    [0.96, -0.035, 0.175, 0.128],
    [1.016, -0.024, 0.121, 0.094],
    [1.042, 0, 0.032, 0.04],
    [1.045, 0, 0.001, 0.001],
  ];
  const pts = [],
    idx = [],
    uv = [],
    n = p.userData.compact ? 12 : 28;
  rings.forEach(([h, x, r, w], i) => {
    for (let j = 0; j < n; j++) {
      pts.push(x + r * Math.cos((TAU * j) / n), h, w * Math.sin((TAU * j) / n));
      uv.push(j / n, i / rings.length);
      const k = i * n + j,
        l = i * n + ((j + 1) % n);
      if (i) idx.push(k - n, k, l, l, l - n, k - n);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  mesh(p, g, m);
  const nose = ball(p, m, 0.18, -0.224, 0.778, 0);
  nose.scale.set(1.33, 0.66, 0.647);
  nose.rotation.z = 0.51;
  ball(p, m, 0.123, -0.345, 0.705, 0).scale.set(0.92, 0.9, 1);
  const mane = crest ?? (m === ivory ? solid(0xe4cba3, 0.1, 0.4) : obsidian);
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    const b = ball(p, mane, 0.107, 0.068 + 0.215 * Math.sin(t * 2.15), 0.996 - t * 0.54, 0, 12);
    b.scale.set(1.12, 0.8, 1 - t * 0.27);
    b.rotation.z = -0.42 - 0.6 * t;
  }
  for (const s of [-1, 1]) {
    const ear = cyl(p, m, 0.008, 0.072, 0.2, -0.082, 1.03, s * 0.089, 8);
    ear.rotation.z = 0.32;
    ear.rotation.x = s * 0.23;
    ball(p, m, 0.105, -0.077, 0.796, s * 0.072);
    ball(p, eye, 0.033, -0.193, 0.884, s * 0.106, 10).scale.set(1.15, 0.84, 1);
    ball(p, trim, 0.05, -0.049, 0.847, s * 0.176, 14);
    tube(p, trim, 0.017, [
      [-0.093, 0.99, s * 0.12],
      [-0.046, 0.855, s * 0.173],
      [-0.055, 0.775, s * 0.16],
      [-0.11, 0.717, s * 0.12],
    ]);
    tube(p, trim, 0.014, [
      [-0.34, 0.677, s * 0.13],
      [-0.175, 0.735, s * 0.142],
      [-0.05, 0.843, s * 0.179],
    ]);
    ball(p, bronze, 0.019, -0.419, 0.709, s * 0.071, 10);
  }
  tube(p, trim, 0.019, [
    [-0.314, 0.671, -0.118],
    [-0.323, 0.77, -0.098],
    [-0.37, 0.812, 0],
    [-0.323, 0.77, 0.098],
    [-0.314, 0.671, 0.118],
  ]);
}
function ally(type, compact) {
  const p = new T.Group();
  p.userData.compact = compact;
  lathe(p, gold, [
    [0.001, 0],
    [0.335, 0],
    [0.362, 0.02],
    [0.365, 0.068],
    [0.35, 0.087],
    [0.01, 0.087],
  ]);
  lathe(p, ivory, [
    [0.34, 0.07],
    [0.361, 0.1],
    [0.335, 0.15],
    [0.28, 0.181],
    [0.263, 0.21],
    [0.26, 0.24],
    [0.24, 0.255],
    [0.207, 0.336],
    [0.175, 0.455],
    [0.165, 0.57],
    [0.2, 0.69],
    [0.001, 0.72],
  ]);
  torus(p, gold, 0.262, 0.024, 0, 0.22, 0);
  torus(p, gems[type], 0.346, 0.012, 0, 0.08, 0);
  if (type === 'rook') {
    lathe(p, ivory, [
      [0.25, 0.23],
      [0.215, 0.35],
      [0.201, 0.535],
      [0.212, 0.57],
      [0.296, 0.638],
      [0.312, 0.71],
      [0.31, 0.758],
      [0.001, 0.758],
    ]);
    torus(p, gold, 0.22, 0.022, 0, 0.568, 0);
    torus(p, gold, 0.299, 0.024, 0, 0.66, 0);
    cyl(p, bronze, 0.209, 0.204, 0.014, 0, 0.76, 0);
    battlements(p, ivory, 0.253, 0.735, 0.157, 7, 0.139);
    torus(p, gold, 0.215, 0.024, 0, 0.447, 0);
    gem(p, gems[type], 0, 0.444, 0.228, 0.088);
  } else if (type === 'bishop') {
    torus(p, gold, 0.19, 0.037, 0, 0.62, 0);
    lathe(p, ivory, [
      [0.17, 0.637],
      [0.249, 0.664],
      [0.238, 0.7],
      [0.133, 0.73],
      [0.001, 0.73],
    ]);
    // The diagonal groove is cut into the mitre's surface.
    const rings = [];
    const slices = compact ? 18 : 54;
    for (let j = 0; j <= slices; j++) {
      const t = j / slices;
      rings.push([0.197 * Math.pow(Math.sin(Math.pow(t, 0.69) * PI), 0.85), 0.695 + t * 0.455]);
    }
    const hat = lathe(p, ivory, rings, 48),
      v = hat.geometry.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i);
      if (Math.abs(x + (y - 0.95) * 0.75) < 0.032 && y > 0.884) v.setZ(i, z * 0.22);
    }
    hat.geometry.computeVertexNormals();
    ball(p, gold, 0.052, 0, 1.155, 0);
    gem(p, gems[type], 0, 0.601, 0.203, 0.09);
  } else if (type === 'knight') {
    const head = group(p);
    head.rotation.y = 0.32;
    horse(head, ivory, gold, midnight);
    gem(p, gems[type], 0, 0.35, 0.215, 0.08);
  } else {
    lathe(p, ivory, [
      [0.21, 0.29],
      [0.145, 0.54],
      [0.151, 0.66],
      [0.224, 0.745],
      [0.232, 0.778],
      [0.152, 0.815],
      [0.002, 0.827],
    ]);
    torus(p, gold, 0.226, 0.025, 0, 0.75, 0);
    crown(p, gold, 0.875, 0.289);
    gem(p, gems[type], 0, 0.845, 0.247, 0.084);
    torus(p, gold, 0.173, 0.015, 0, 0.499, 0);
  }
  return batch(p);
}
function foe(type, compact) {
  const p = new T.Group();
  p.userData.compact = compact;
  lathe(
    p,
    midnight,
    [
      [0.001, 0.01],
      [0.265, 0.01],
      [0.28, 0.063],
      [0.256, 0.117],
      [0.19, 0.15],
      [0.124, 0.31],
      [0.152, 0.422],
      [0.001, 0.445],
    ],
    24,
  );
  torus(p, crimson, 0.255, 0.02, 0, 0.096, 0, 24);
  if (type === 'empress') {
    lathe(p, ink, [
      [0.19, 0.14],
      [0.15, 0.42],
      [0.22, 0.55],
      [0.115, 0.607],
      [0.001, 0.62],
    ]);
    torus(p, crimson, 0.208, 0.028, 0, 0.532, 0, 24);
    ball(p, midnight, 0.201, 0, 0.732, 0);
    crown(p, crimson, 0.864, 0.31);
    const imperial = solid(0xff174b, 0.2, 0.3, 0x990612);
    gem(p, imperial, 0, 0.863, 0.244, 0.09);
    for (const s of [-1, 1]) {
      ball(p, fire, 0.039, 0.083 * s, 0.701, 0.18, 12).scale.set(1.48, 0.57, 0.42);
      const shoulder = cyl(p, crimson, 0.015, 0.11, 0.29, s * 0.226, 0.47, 0, 6);
      shoulder.rotation.z = -s * 0.48;
      torus(p, imperial, 0.113, 0.016, s * 0.215, 0.413, 0, 12);
    }
  } else if (type === 'herald') {
    const ward = solid(0x24dfe2, 0.24, 0.14, 0x088b84);
    torus(p, ward, 0.18, 0.045, 0, 0.35, 0, 24);
    ball(p, ink, 0.193, 0, 0.51, 0, 16);
    lathe(
      p,
      obsidian,
      [
        [0.14, 0.598],
        [0.227, 0.63],
        [0.192, 0.762],
        [0.125, 0.85],
        [0.025, 0.965],
        [0.001, 0.974],
      ],
      24,
    );
    torus(p, ward, 0.19, 0.023, 0, 0.722, 0, 18);
    gem(p, ward, 0, 0.657, 0.21, 0.076);
    for (const s of [-1, 1]) ball(p, fire, 0.03, 0.067 * s, 0.496, 0.185, 10).scale.set(1.48, 0.6, 0.51);
    ball(p, ward, 0.07, 0, 0.968, 0, 12);
    const crook = torus(p, ward, 0.109, 0.024, 0.299, 0.626, 0.04, 18);
    crook.rotation.x = 0;
    cyl(p, bronze, 0.019, 0.016, 0.41, 0.299, 0.317, 0.04, 9);
  } else if (type === 'rider') {
    const h = group(p);
    h.scale.setScalar(0.78);
    h.rotation.y = 1.04;
    horse(h, ink, crimson, fire);
  } else if (type === 'wall') {
    cyl(p, obsidian, 0.23, 0.224, 0.46, 0, 0.367, 0, 10);
    cyl(p, midnight, 0.306, 0.242, 0.171, 0, 0.624, 0, 10);
    battlements(p, obsidian, 0.241, 0.694, 0.149, 6, 0.17);
    torus(p, crimson, 0.28, 0.032, 0, 0.583, 0, 16);
    gem(p, fire, 0, 0.338, 0.22, 0.081);
  } else {
    torus(p, type === 'king' ? bronze : crimson, 0.178, 0.044, 0, 0.37, 0, 24);
    ball(p, ink, 0.209, 0, 0.59, 0, 20);
    const trim = type === 'shade' ? gems.knight : crimson;
    torus(p, trim, 0.193, 0.017, 0, 0.644, 0, 24);
    for (const s of [-1, 1]) {
      const brow = ball(p, type === 'shade' ? flat(0xf6a3ff) : fire, 0.044, 0.077 * s, 0.561, 0.193, 10);
      brow.scale.set(1.45, 0.55, 0.42);
      brow.rotation.z = s * 0.31;
    }
    if (type === 'king') {
      crown(p, bronze, 0.78, 0.28);
      gem(p, fire, 0, 0.81, 0.24, 0.079);
    }
    if (type === 'shade') {
      cyl(p, ink, 0.013, 0.224, 0.303, 0, 0.82, 0, 12);
      ball(p, gems.knight, 0.048, 0, 1, 0, 8);
    }
  }
  return batch(p);
}
const templates = new Map();
export function model(type, hostile = false, compact = false) {
  const key = type + (compact ? '_compact' : '');
  if (!templates.has(key)) templates.set(key, hostile ? foe(type, compact) : ally(type, compact));
  return templates.get(key).clone();
}
export const sizes = {
  pawn: 0.84,
  shade: 0.86,
  wall: 0.98,
  rider: 0.92,
  king: 1.26,
  herald: 0.92,
  empress: 1.13,
};
export function makeGate(parent, z) {
  const p = group(parent, -4.55, 0, z),
    base = group(p);
  cyl(base, ink, 0.86, 0.75, 0.32, 0, -0.17, 0, 10);
  cyl(base, obsidian, 0.82, 0.86, 0.12, 0, 0.015, 0, 10);
  const ring = group(p, 0, 0.78, 0);
  ring.rotation.order = 'YXZ';
  ring.rotation.y = 0.697;
  ring.rotation.x = -0.44;
  const stones = group(ring);
  torus(stones, midnight, 0.72, 0.166, 0, 0, 0).rotation.x = 0;
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18;
    const stone = box(
      stones,
      i % 2 ? obsidian : ink,
      0.23,
      0.284,
      0.334,
      Math.sin(a) * 0.742,
      Math.cos(a) * 0.742,
      0,
      0.035,
    );
    stone.rotation.z = -a;
    if (i % 3 === 0) {
      const tooth = cyl(
        stones,
        midnight,
        0.015,
        0.127,
        0.376,
        Math.sin(a) * 0.954,
        Math.cos(a) * 0.954,
        0,
        5,
      );
      tooth.rotation.z = -a;
    }
    if (i % 2 === 0)
      box(stones, fire, 0.034, 0.146, 0.025, Math.sin(a) * 0.716, Math.cos(a) * 0.716, 0.171).rotation.z = -a;
  }
  torus(stones, crimson, 0.601, 0.055, 0, 0, 0.135).rotation.x = 0;
  torus(stones, flat(0xff7822), 0.56, 0.022, 0, 0, 0.156).rotation.x = 0;
  gem(stones, fire, 0, 0.762, 0.23, 0.14);
  batch(stones);
  batch(base);
  const tex = texture(256, (c) => {
    const g = c.createRadialGradient(128, 128, 6, 128, 128, 129);
    for (const [off, color] of [
      [0, '#120312'],
      [0.42, '#210518'],
      [0.78, '#c5122e'],
      [0.96, '#ff7710'],
      [1, '#ffda48'],
    ])
      g.addColorStop(off, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    const rand = seedRandom();
    for (let i = 0; i < 128; i++) {
      const start = rand() * TAU,
        radius = rand() * 65 + 38;
      c.beginPath();
      for (let j = 0; j < 20; j++) {
        const a = start + j * 0.13,
          r = radius * (0.68 + j * 0.031) + Math.sin(a * 4) * 2;
        c.lineTo(128 + Math.sin(a) * r, 128 + Math.cos(a) * r);
      }
      c.lineWidth = rand() * 7;
      c.strokeStyle = 'rgba(255,' + Math.floor(rand() * 100) + ',24,' + rand() ** 3 * 0.49 + ')';
      c.stroke();
    }
    for (let j = 0; j < 108; j++) {
      const a = rand() * TAU,
        r = rand() * 83 + 43;
      c.beginPath();
      c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rand() * 2.2, 0, TAU);
      c.fillStyle = '#ffae4abf';
      c.fill();
    }
  });
  const disk = mesh(ring, new T.CircleGeometry(0.586, 48), flat(0xffffff, 1, { map: tex }), 0, 0, 0.1);
  const light = new T.PointLight(0xff2805, 3.8, 2.85, 1.7);
  light.position.set(0.56, 0.75, 0.32);
  p.add(light);
  return { p, disk, light };
}
export function makeCastle(parent, z, roofColor = 0x1870df) {
  const p = group(parent, 4.52, 0, z),
    base = group(p);
  base.rotation.y = -0.43;
  cyl(base, bronze, 0.89, 0.76, 0.38, 0, -0.165, 0, 12);
  cyl(base, gold, 0.87, 0.9, 0.09, 0, 0.037, 0, 12);
  cyl(base, ivory, 0.805, 0.852, 0.108, 0, 0.119, 0, 12);
  torus(base, gold, 0.811, 0.022, 0, 0.155, 0, 12);
  torus(base, bronze, 0.823, 0.055, 0, -0.17, 0, 12);
  const blue = solid(roofColor, 0.19, 0.34),
    ledge = solid(0xcfb293, 0.1, 0.7),
    darkBlue = solid(0x122659, 0.2, 0.3),
    slate = solid(new T.Color(roofColor).multiplyScalar(0.65), 0.19, 0.35);
  for (let i = -1; i <= 1; i++) box(base, ivory, 0.126, 0.127, 0.144, i * 0.188, 0.866, 0.294, 0.014);
  for (let i = 0; i < 3; i++)
    box(
      base,
      ledge,
      0.413 + i * 0.052,
      0.147 - i * 0.046,
      0.15,
      0,
      0.204 - i * 0.018,
      0.442 + i * 0.104,
      0.009,
    );
  box(base, ivory, 0.93, 0.675, 0.67, 0, 0.467, 0.011, 0.036);
  box(base, blue, 0.98, 0.101, 0.71, 0, 0.75, 0.012, 0.022);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.477,
      h = i === 0 ? 1.13 : 0.76,
      b = i === 0 ? 0.34 : 0.237,
      tz = i === 0 ? -0.19 : 0.185;
    cyl(base, ivory, b * 0.84, b, h, x, 0.17 + h / 2, tz, 12);
    cyl(base, gold, b * 1.04, b * 0.88, 0.084, x, h + 0.126, tz, 12);
    cyl(base, ivory, b * 1.05, b * 1.04, 0.117, x, h + 0.211, tz, 12);
    const roof = i === 0 ? 0.612 : 0.414;
    for (let j = 0; j < 4; j++) {
      const width = b * (1.38 - j * 0.324);
      cyl(
        base,
        j % 2 ? blue : slate,
        j === 3 ? 0.015 : width - b * 0.42,
        width,
        roof * 0.258,
        x,
        h + 0.265 + roof * (0.125 + j * 0.25),
        tz,
        14,
      );
      cyl(base, darkBlue, width, width, 0.018, x, h + 0.259 + roof * j * 0.25, tz, 14);
    }
    cyl(base, gold, b * 1.34, b * 1.34, 0.036, x, h + 0.238, tz, 14);
    ball(base, gold, 0.052, x, h + 0.258 + roof, tz, 10);
    for (let j = 0; j < 4; j++) {
      const level = j / 4;
      cyl(
        base,
        ledge,
        b * (1 - level * 0.16) + 0.01,
        b * (1 - level * 0.16) + 0.01,
        0.018,
        x,
        0.189 + level * h,
        tz,
        12,
      );
    }
    cyl(base, ledge, b * 1.065, b * 1.108, 0.102, x, 0.212, tz, 12);
    for (let j = 0; j < 6; j++) {
      const wing = group(base, x, h - 0.071, tz);
      wing.rotation.y = (TAU * j) / 6;
      box(wing, darkBlue, b * 0.287, 0.217, 0.038, 0, 0, b * 0.9, 0.008);
      box(wing, azure, b * 0.15, 0.135, 0.031, 0, 0.01, b * 0.92);
      box(wing, gold, b * 0.42, 0.032, 0.064, 0, -0.116, b * 0.91);
    }
  }
  box(base, bronze, 0.368, 0.325, 0.043, 0, 0.321, 0.36, 0.015);
  ball(base, bronze, 0.184, 0, 0.474, 0.361).scale.z = 0.16;
  box(base, midnight, 0.296, 0.325, 0.05, 0, 0.321, 0.385);
  ball(base, midnight, 0.148, 0, 0.474, 0.385).scale.z = 0.21;
  for (let i = -1; i <= 1; i++) cyl(base, gold, 0.012, 0.012, 0.322, i * 0.075, 0.39, 0.42, 8);
  gem(base, gems.rook, 0, 0.765, 0.401, 0.109);
  cyl(base, gold, 0.014, 0.017, 0.452, 0, 2.18, -0.19, 10);
  ball(base, gold, 0.037, 0, 2.436, -0.19, 8);
  batch(base);
  const flag = mesh(
    p,
    new T.PlaneGeometry(0.61, 0.281, 15, 4).translate(0.305, 0, 0),
    solid(0xffffff, 0.07, 0.53, 0x08112c),
    0.08,
    2.261,
    -0.175,
  );
  flag.material.map = texture(
    256,
    (c) => {
      c.fillStyle = '#' + new T.Color(roofColor).getHexString();
      c.fillRect(0, 0, 256, 128);
      c.fillStyle = '#ffd964';
      c.fillRect(0, 0, 256, 8);
      c.fillRect(0, 120, 256, 8);
      c.beginPath();
      c.moveTo(46, 39);
      c.lineTo(73, 56);
      c.lineTo(93, 26);
      c.lineTo(113, 56);
      c.lineTo(140, 39);
      c.lineTo(127, 84);
      c.lineTo(59, 84);
      c.closePath();
      c.fill();
      c.fillRect(58, 90, 70, 7);
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      c.moveTo(256, 0);
      c.lineTo(212, 64);
      c.lineTo(256, 128);
      c.fill();
    },
    128,
  );
  flag.material.alphaTest = 0.5;
  flag.material.side = T.DoubleSide;
  return { p, flag };
}

import * as T from 'three';
import {
  model,
  gold,
  ivory,
  group,
  mesh,
  batch,
  solid,
  flat,
  ball,
  box,
  cyl,
  torus,
  lathe,
  gem,
  horse,
  tube,
  TAU,
  PI,
} from './models.js';

// Three ranks share a footprint. The silhouette, enamel and metalwork
// change, so the crown of the piece is legible even from a steep camera.
export const ALLY_SCALE = 0.9;
export const crests = { rook: 1.04, bishop: 1.31, knight: 1.29, queen: 1.32 };
const navy = solid(0x263356, 0.22, 0.37);
const sun = solid(0xffcc48, 0.39, 0.255, 0x552100);
const flash = flat(0xfffada);
const tiles = {
  rook: [0x1971ec, 0x0d399d, 0x32ddff, 0x0049a7],
  bishop: [0x12be75, 0x037366, 0x26ffb6, 0x00744b],
  knight: [0x9947ee, 0x5126ab, 0xe68aff, 0x6314af],
  queen: [0xfa661b, 0xb52631, 0xff4454, 0xbe061c],
};
const palette = Object.fromEntries(
  Object.entries(tiles).map(([name, [main, rim, highlight, glow]]) => [
    name,
    {
      lacquer: solid(main, 0.15, 0.22, new T.Color(main).multiplyScalar(0.16)),
      deep: solid(rim, 0.14, 0.33, new T.Color(rim).multiplyScalar(0.12)),
      stone: solid(highlight, 0.18, 0.13, glow),
    },
  ]),
);
function jewel(p, stone, x, y, z, r, h) {
  // A low pavilion, wide girdle and sloping crown catch the light separately.
  const part = group(p, x, y, z);
  cyl(part, stone, r, 0.12 * r, h * 0.52, 0, -h * 0.23, 0, 7);
  cyl(part, stone, r * 0.53, r, h * 0.35, 0, h * 0.205, 0, 7);
  cyl(part, flash, r * 0.34, r * 0.54, h * 0.1, 0, h * 0.428, 0, 7);
  return part;
}
function foot(p, { lacquer, deep }, royal) {
  lathe(
    p,
    royal ? sun : gold,
    [
      [0.001, 0],
      [0.318, 0],
      [0.356, 0.023],
      [0.361, 0.07],
      [0.349, 0.088],
      [0.001, 0.088],
    ],
    32,
  );
  lathe(
    p,
    royal ? deep : lacquer,
    [
      [0.333, 0.06],
      [0.35, 0.093],
      [0.349, 0.124],
      [0.293, 0.162],
      [0.254, 0.178],
      [0.228, 0.24],
      [0.001, 0.24],
    ],
    32,
  );
  torus(p, royal ? sun : ivory, 0.338, 0.018, 0, 0.126, 0, 28);
  lathe(
    p,
    royal ? sun : ivory,
    [
      [0.304, 0.159],
      [0.311, 0.181],
      [0.262, 0.222],
      [0.244, 0.251],
      [0.226, 0.288],
      [0.001, 0.286],
    ],
    32,
  );
  torus(p, gold, 0.262, 0.024, 0, 0.216, 0, 28);
  if (royal) {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      const stud = mesh(
        p,
        new T.OctahedronGeometry(0.043),
        sun,
        0.346 * Math.sin(a),
        0.101,
        0.346 * Math.cos(a),
      );
      stud.rotation.y = a;
      stud.scale.z = 0.54;
    }
  }
}
function tower(p, c, royal) {
  const { lacquer, deep, stone } = c;
  lathe(
    p,
    royal ? gold : lacquer,
    [
      [0.268, 0.216],
      [0.222, 0.345],
      [0.205, 0.525],
      [0.226, 0.58],
      [0.317, 0.628],
      [0.321, 0.697],
      [0.291, 0.718],
      [0.001, 0.718],
    ],
    28,
  );
  // Long inset channels below a separate, overhanging parapet.
  const ribs = royal ? 8 : 4;
  for (let i = 0; i < ribs; i++) {
    const a = (TAU * (i + 0.5)) / ribs;
    const edge = group(p);
    edge.rotation.y = a;
    const plate = box(
      edge,
      royal ? lacquer : ivory,
      royal ? 0.079 : 0.065,
      0.386,
      0.073,
      0,
      0.419,
      0.233,
      0.014,
    );
    plate.rotation.x = -0.177;
  }
  torus(p, gold, 0.227, 0.028, 0, 0.539, 0, 28);
  torus(p, royal ? sun : ivory, 0.303, 0.028, 0, 0.631, 0, 28);
  cyl(p, royal ? sun : deep, 0.342, 0.342, 0.123, 0, 0.707, 0, 24);
  torus(p, gold, 0.331, 0.016, 0, 0.688, 0, 28);
  cyl(p, deep, 0.24, 0.25, 0.021, 0, 0.771, 0, 24);
  if (royal) {
    // Four paired corner turrets form a square keep around a bright sapphire.
    for (let i = 0; i < 4; i++) {
      const turret = group(p);
      turret.rotation.y = ((i + 0.5) * PI) / 2;
      box(turret, gold, 0.232, 0.235, 0.17, 0, 0.805, 0.278, 0.026);
      box(turret, lacquer, 0.147, 0.089, 0.028, 0, 0.821, 0.362, 0.012);
      box(turret, sun, 0.241, 0.077, 0.183, 0, 0.937, 0.278, 0.022);
    }
    torus(p, sun, 0.184, 0.023, 0, 0.819, 0, 16);
    jewel(p, stone, 0, 0.899, 0, 0.168, 0.267);
    gem(p, deep, 0, 0.403, 0.255, 0.111);
    gem(p, stone, 0, 0.412, 0.306, 0.068);
  } else {
    for (let i = 0; i < 6; i++) {
      const wall = group(p);
      wall.rotation.y = ((i + 0.5) * TAU) / 6;
      box(wall, ivory, 0.191, 0.17, 0.138, 0, 0.805, 0.271, 0.016);
      box(wall, gold, 0.197, 0.038, 0.145, 0, 0.88, 0.271, 0.012);
    }
    cyl(p, lacquer, 0.177, 0.177, 0.065, 0, 0.784, 0, 12);
    jewel(p, stone, 0, 0.843, 0, 0.11, 0.11);
    gem(p, stone, 0, 0.41, 0.237, 0.099);
  }
}

// A repeating curved leaf. Two ridges on each side meet at the spine.
// This still has volume in profile, unlike a camera-facing decoration.
function leaf(parent, material, origin, direction, length, width, bow) {
  const f = group(parent, ...origin);
  const pts = [],
    uv = [],
    idx = [];
  const sides = 6,
    rows = parent.userData.compact ? 5 : 9;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const span = width * (0.03 + 0.97 * Math.pow(Math.sin(PI * t), 0.75)) * (1.15 - 0.38 * t);
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides,
        k = j * sides + i,
        l = j * sides + ((i + 1) % sides);
      pts.push(Math.cos(a) * span + bow * Math.sin(t * PI), length * t, Math.sin(a) * span * 0.54);
      uv.push(i / sides, t);
      if (j) idx.push(k - sides, k, l, l, l - sides, k - sides);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(f, geo, material);
  f.rotation.z = direction;
  return f;
}
function bishop(p, c, royal) {
  const { deep, lacquer, stone } = c;
  lathe(
    p,
    lacquer,
    [
      [0.251, 0.232],
      [0.221, 0.342],
      [0.154, 0.5],
      [0.149, 0.593],
      [0.189, 0.662],
      [0.205, 0.691],
      [0.05, 0.704],
    ],
    32,
  );
  // A shoulder cape with an ivory lining on the second rank.
  lathe(
    p,
    royal ? sun : ivory,
    [
      [0.162, 0.394],
      [0.2, 0.439],
      [0.283, 0.502],
      [0.275, 0.539],
      [0.192, 0.62],
      [0.154, 0.682],
      [0.055, 0.687],
    ],
    24,
  );
  torus(p, gold, 0.265, 0.022, 0, 0.506, 0, 24);
  torus(p, deep, 0.191, 0.019, 0, 0.618, 0, 24);
  gem(p, stone, 0, 0.519, 0.277, 0.092);
  torus(p, royal ? sun : gold, 0.216, 0.038, 0, 0.7, 0, 32);
  const rows = p.userData.compact ? 16 : 31;
  const rings = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows;
    return [0.225 * Math.pow(Math.sin(Math.pow(t, 0.69) * PI), 0.9), 0.686 + 0.481 * t];
  });
  lathe(p, royal ? sun : lacquer, rings, 32);
  // Follow the turning of the mitre exactly. A second, thinner enamel
  // strand makes the cut read at both mesh resolutions.
  const seam = Array.from({ length: 11 }, (_, i) => {
    const y = 0.852 + i * 0.0222;
    const x = (0.954 - y) * 0.76;
    const r = 0.225 * Math.pow(Math.sin(Math.pow((y - 0.686) / 0.481, 0.69) * PI), 0.9);
    return [x, y, Math.sqrt(Math.max(0, r * r - x * x))];
  });
  tube(p, royal ? deep : gold, 0.024, seam);
  tube(
    p,
    royal ? lacquer : sun,
    0.009,
    seam.map(([x, y, z]) => [x - 0.003, y, z + 0.02]),
  );
  for (const s of [-1, 1]) {
    leaf(p, royal ? sun : ivory, [s * 0.093, 0.684, 0.029], -s * 0.54, 0.36, 0.069, s * 0.062);
    if (royal) {
      leaf(p, lacquer, [s * 0.207, 0.69, -0.022], -s * 0.42, 0.462, 0.066, s * 0.061);
      leaf(p, sun, [s * 0.18, 0.605, -0.035], -s * 0.78, 0.295, 0.052, s * 0.028);
      leaf(p, stone, [s * 0.103, 0.69, 0.135], -s * 0.68, 0.203, 0.044, s * 0.031);
    }
  }
  if (royal) {
    torus(p, gold, 0.067, 0.022, 0, 1.135, 0, 16);
    jewel(p, stone, 0, 1.209, 0, 0.091, 0.173);
    gem(p, deep, 0, 0.781, 0.188, 0.075);
  } else {
    ball(p, gold, 0.068, 0, 1.15, 0, 12);
    jewel(p, stone, 0, 1.199, 0, 0.045, 0.095);
  }
}

function knight(p, c, royal) {
  const { lacquer, deep, stone } = c;
  const head = group(p);
  head.rotation.y = 0.32;
  horse(head, ivory, gold, navy, royal ? deep : lacquer);
  // Barding follows the taper of the neck. The horse's face stays ivory.
  const mail = group(head, 0.045, 0, 0);
  const collar = lathe(
    mail,
    royal ? gold : lacquer,
    [
      [0.274, 0.235],
      [0.293, 0.331],
      [0.275, 0.378],
      [0.199, 0.507],
      [0.174, 0.596],
      [0.003, 0.618],
    ],
    22,
  );
  collar.scale.set(1, 1, 0.846);
  const band = torus(mail, royal ? sun : gold, 0.276, 0.021, 0, 0.344, 0, 24);
  band.scale.y = 0.847;
  const upper = torus(mail, royal ? sun : deep, 0.184, 0.023, 0, 0.562, 0, 24);
  upper.scale.y = 0.83;
  for (const s of [-1, 1]) {
    const plate = group(head, 0.058, 0.406, 0.212 * s);
    const escutcheon = mesh(plate, new T.OctahedronGeometry(0.155), royal ? deep : gold);
    escutcheon.scale.set(0.85, 1.08, 0.44);
    const light = mesh(plate, new T.OctahedronGeometry(0.105), stone, 0, 0.012, 0.054 * s);
    light.scale.set(0.82, 1, 0.46);
    const brim = ball(head, royal ? sun : lacquer, 0.09, -0.062, 0.941, s * 0.131, 10);
    brim.scale.set(1.29, 0.49, 0.65);
    brim.rotation.z = 0.51;
    ball(head, navy, 0.037, -0.192, 0.873, s * 0.126, 12).scale.set(1.04, 0.98, 1);
    ball(head, flash, 0.011, -0.204, 0.888, s * 0.158, 8);
    tube(head, royal ? gold : deep, 0.023, [
      [-0.223, 0.922, s * 0.102],
      [-0.13, 0.983, s * 0.123],
      [-0.036, 1.019, s * 0.118],
      [0.083, 0.98, s * 0.086],
    ]);
    if (royal) {
      leaf(head, sun, [0.143, 0.494, s * 0.146], -0.85, 0.339, 0.085, 0.043);
      leaf(head, sun, [0.144, 0.432, s * 0.135], -1.13, 0.285, 0.063, 0.029);
      gem(plate, lacquer, 0, 0.008, s * 0.069, 0.062);
    }
  }
  const visor = ball(head, royal ? sun : lacquer, 0.14, -0.178, 0.927, 0, 16);
  visor.scale.set(1.04, 0.42, 0.78);
  visor.rotation.z = 0.56;
  ball(head, stone, 0.049, -0.202, 0.978, 0, 10);
  // A swept crest replaces a helmet spike to keep the knight in profile.
  if (royal) {
    for (let i = 0; i < 3; i++) {
      const plume = leaf(
        head,
        i === 1 ? stone : lacquer,
        [-0.021 + i * 0.058, 1.01 - i * 0.03, 0],
        -1.1 - i * 0.246,
        0.412 - i * 0.047,
        0.086,
        -0.111,
      );
      plume.scale.z = 1.69;
    }
    tube(head, sun, 0.026, [
      [0.045, 1.03, -0.112],
      [0.063, 1.097, 0],
      [0.045, 1.03, 0.112],
    ]);
  } else {
    const crest = leaf(head, lacquer, [0.05, 0.965, 0], -1.17, 0.303, 0.098, -0.055);
    crest.scale.z = 1.36;
  }
}

function queen(p, c, royal) {
  const { lacquer, deep, stone } = c;
  // A scalloped dress carries the same warm enamel up to the diadem.
  lathe(
    p,
    royal ? sun : lacquer,
    [
      [0.261, 0.214],
      [0.268, 0.294],
      [0.191, 0.408],
      [0.135, 0.579],
      [0.161, 0.695],
      [0.222, 0.748],
      [0.205, 0.817],
      [0.018, 0.85],
    ],
    32,
  );
  for (let i = 0; i < 8; i++) {
    const panel = group(p);
    panel.rotation.y = (TAU * (i + 0.5)) / 8;
    const drape = leaf(panel, royal ? deep : ivory, [0, 0.233, 0.262], 0, 0.31, 0.069, 0);
    drape.rotation.x = -0.312;
  }
  torus(p, gold, 0.272, 0.024, 0, 0.285, 0, 32);
  torus(p, royal ? deep : gold, 0.155, 0.028, 0, 0.526, 0, 28);
  lathe(
    p,
    royal ? deep : ivory,
    [
      [0.139, 0.551],
      [0.186, 0.622],
      [0.251, 0.663],
      [0.258, 0.71],
      [0.219, 0.751],
      [0.045, 0.76],
    ],
    24,
  );
  torus(p, royal ? sun : gold, 0.253, 0.023, 0, 0.7, 0, 32);
  gem(p, stone, 0, 0.673, 0.259, 0.087);
  const n = royal ? 7 : 6;
  cyl(p, royal ? gold : deep, 0.284, 0.19, 0.177, 0, 0.84, 0, 24);
  torus(p, sun, 0.261, 0.027, 0, 0.909, 0, 28);
  // Three-sided prongs and ball finials frame a brilliant cut centre stone.
  for (let i = 0; i < n; i++) {
    const peak = group(p);
    peak.rotation.y = ((i + 0.5) * TAU) / n;
    const high = royal ? 0.285 : 0.212;
    const point = cyl(peak, royal ? sun : gold, 0.008, 0.102, high, 0, 0.923 + high * 0.345, 0.28, 5);
    point.rotation.x = 0.52;
    const ballY = 0.923 + 0.79 * high;
    ball(peak, royal ? sun : ivory, royal ? 0.047 : 0.04, 0, ballY, 0.28 + high * 0.236, 10);
    if (royal) gem(peak, stone, 0, 0.901, 0.282, 0.05);
  }
  if (royal) {
    cyl(p, deep, 0.199, 0.208, 0.118, 0, 0.98, 0, 16);
    torus(p, sun, 0.169, 0.029, 0, 1.048, 0, 24);
    const top = jewel(p, stone, 0, 1.153, 0, 0.178, 0.296);
    top.rotation.y = 0.28;
  } else {
    ball(p, ivory, 0.172, 0, 0.939, 0, 20);
    jewel(p, lacquer, 0, 1.097, 0, 0.106, 0.161);
    gem(p, stone, 0, 0.854, 0.26, 0.081);
  }
}
const carve = { rook: tower, bishop, knight, queen };
const upgraded = new Map();
export function miniature(type, hostile = false, compact = false, rank = 1) {
  if (hostile || rank === 1) return model(type, hostile, compact);
  const key = type + '-' + rank + (compact ? '-compact' : '');
  if (!upgraded.has(key)) {
    const p = new T.Group();
    p.userData.compact = compact;
    p.userData.rank = rank;
    p.userData.variant = key;
    const royal = rank === 3;
    foot(p, palette[type], royal);
    carve[type](p, palette[type], royal);
    upgraded.set(key, batch(p));
  }
  return upgraded.get(key).clone();
}

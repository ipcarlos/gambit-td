import * as T from 'three';
import {
  PI,
  TAU,
  group,
  mesh,
  ball,
  box,
  cyl,
  lathe,
  torus,
  tube,
  solid,
  ivory,
  gold,
  bronze,
} from './models.js';

// Collectibles have their own silhouettes. The same miniature goes from the
// reward screen to the in-game satchel and to the player's handbook.
const sun = solid(0xffc42c, 0.24, 0.31, 0x552100),
  honey = solid(0xff8506, 0.32, 0.38, 0x351202),
  silver = solid(0xb9dbff, 0.28, 0.27, 0x06183b),
  blue = solid(0x1644e5, 0.24, 0.4, 0x0823ae),
  night = solid(0x26104c, 0.1, 0.38),
  violet = solid(0x8233c9, 0.14, 0.41),
  grape = solid(0x4821b8, 0.22, 0.33),
  ruby = solid(0xe20946, 0.23, 0.27, 0x920108),
  red = solid(0xca172b, 0.18, 0.45),
  ice = solid(0x26e9ff, 0.25, 0.25, 0x0465b4),
  grass = solid(0x13cba1, 0.28, 0.23, 0x009963),
  pink = solid(0xff3d93, 0.27, 0.25, 0x470425),
  teak = solid(0xad4310, 0.05, 0.54),
  leather = solid(0x582035, 0.05, 0.53),
  coal = solid(0x19152d, 0.06, 0.47),
  ember = solid(0xff5217, 0.12, 0.43, 0x990c01),
  yellow = solid(0xffe142, 0.13, 0.31, 0xb26401);

function relief(p, m, points, depth = 0.1, z = 0, bev = 0.016) {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(
    p,
    new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: bev > 0,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
    }),
    m,
    0,
    0,
    z - depth / 2,
  );
}
function lens(p, mat, x, y, z, r) {
  const b = mesh(p, new T.OctahedronGeometry(r), mat, x, y, z);
  b.scale.set(0.85, 1.22, 0.7);
  return b;
}
function gem(p, mat, x, y, z, r) {
  lens(p, honey, x, y, z - 0.025, r * 1.35);
  lens(p, sun, x, y, z, r * 1.24);
  lens(p, mat, x, y, z + r * 0.35, r);
  ball(p, ivory, r * 0.12, x - r * 0.22, y + r * 0.52, z + r * 0.59, 8);
}
function face(p, m, r, d, x = 0, y = 0, z = 0, n = 40) {
  const c = cyl(p, m, r, r, d, x, y, z, n);
  c.rotation.x = PI / 2;
  return c;
}
function rim(p, m, r, t, x = 0, y = 0, z = 0) {
  const c = torus(p, m, r, t, x, y, z);
  c.rotation.x = 0;
  return c;
}
function disc(p, x, y, z, s = 1) {
  const parent = group(p, x, y, z);
  parent.scale.setScalar(s);
  face(parent, honey, 0.15, 0.046);
  face(parent, sun, 0.139, 0.04, 0, 0, 0.01);
  rim(parent, yellow, 0.13, 0.012, 0, 0, 0.025);
  relief(
    parent,
    honey,
    [
      [-0.081, 0.039],
      [-0.038, 0.014],
      [0, 0.065],
      [0.04, 0.014],
      [0.081, 0.039],
      [0.059, -0.049],
      [-0.059, -0.049],
    ],
    0.015,
    0.035,
    0.005,
  );
  return parent;
}
const diamond = [
  [-0.158, -0.2],
  [-0.134, 0.383],
  [0, 0.643],
  [0.134, 0.383],
  [0.158, -0.2],
];
function sword(p) {
  p.rotation.set(0.16, -0.19, -0.67);
  relief(p, silver, diamond, 0.07);
  relief(p, ivory, [diamond[0], diamond[1], diamond[2], [0, -0.2]], 0.025, 0.036, 0.004);
  relief(
    p,
    ice,
    [
      [-0.036, -0.1],
      [0, 0.34],
      [0.036, -0.1],
    ],
    0.02,
    0.051,
    0.003,
  );
  cyl(p, grape, 0.068, 0.071, 0.38, 0, -0.355, 0);
  for (const y of [-0.472, -0.383, -0.294]) torus(p, violet, 0.065, 0.016, 0, y, 0);
  ball(p, gold, 0.099, 0, -0.538, 0);
  relief(
    p,
    sun,
    [
      [-0.32, -0.066],
      [-0.236, -0.116],
      [0, -0.085],
      [0.236, -0.116],
      [0.32, -0.066],
      [0.324, -0.19],
      [0.24, -0.24],
      [0, -0.22],
      [-0.24, -0.24],
      [-0.324, -0.19],
    ],
    0.17,
    -0.003,
    0.028,
  );
  gem(p, ruby, 0, -0.146, 0.115, 0.115);
}
function chest(p) {
  p.rotation.set(0.16, -0.36, -0.105);
  box(p, leather, 0.99, 0.43, 0.65, 0, -0.157, 0, 0.064);
  for (const y of [-0.262, -0.109]) box(p, teak, 0.994, 0.14, 0.663, 0, y, 0, 0.022);
  box(p, sun, 1.035, 0.059, 0.695, 0, 0.035, 0, 0.025);
  box(p, honey, 1.035, 0.068, 0.695, 0, -0.353, 0, 0.023);
  const lid = group(p, 0, 0.06, -0.315);
  lid.rotation.x = -1.24;
  box(lid, teak, 0.994, 0.25, 0.644, 0, 0.13, 0.321, 0.112);
  box(lid, leather, 0.94, 0.18, 0.6, 0, 0.065, 0.322, 0.082);
  for (const x of [-0.393, 0.393]) {
    box(lid, sun, 0.113, 0.265, 0.671, x, 0.124, 0.324, 0.082);
    box(p, sun, 0.11, 0.44, 0.69, x, -0.16, 0, 0.02);
    for (const y of [-0.285, -0.058]) ball(p, bronze, 0.027, x, y, 0.349, 12);
  }
  box(lid, sun, 1.04, 0.067, 0.7, 0, -0.008, 0.324, 0.018);
  box(lid, leather, 0.9, 0.025, 0.59, 0, -0.046, 0.324, 0.017);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const coin = disc(
        p,
        (i - 2) * 0.178,
        0.121 + Math.abs(Math.sin(i * 12 + j * 4)) * 0.091,
        (j - 1) * 0.172,
        0.76 + Math.cos(i) * 0.08,
      );
      coin.rotation.set(-1.1 + 0.57 * Math.sin(j + 12 * i), 0.3 * i, 0.7 * i);
    }
  for (const [x, y, z, m] of [
    [-0.19, 0.271, 0.156, ice],
    [0.192, 0.254, 0.008, ruby],
    [0.36, 0.231, 0.188, grass],
    [-0.34, 0.182, 0.238, ruby],
  ])
    lens(p, m, x, y, z, 0.091).rotation.z = x * 2;
  disc(p, 0.017, 0.333, 0.032, 0.88).rotation.y = -0.23;
  box(p, gold, 0.227, 0.217, 0.105, 0, -0.054, 0.348, 0.03);
  gem(p, ice, 0, -0.04, 0.413, 0.085);
}
function crystal(p) {
  p.rotation.set(-0.03, 0.21, -0.19);
  for (let i = 0; i < 6; i++) {
    let f = group(p);
    f.rotation.z = (i * PI) / 3;
    relief(
      f,
      blue,
      [
        [-0.047, 0.013],
        [-0.047, 0.31],
        [-0.086, 0.39],
        [0, 0.57],
        [0.086, 0.39],
        [0.047, 0.31],
        [0.047, 0.013],
      ],
      0.099,
    );
    relief(
      f,
      ice,
      [
        [-0.04, 0.14],
        [-0.04, 0.31],
        [-0.082, 0.39],
        [0, 0.56],
        [0.082, 0.39],
        [0.04, 0.31],
        [0.04, 0.14],
      ],
      0.04,
      0.043,
      0.005,
    );
    relief(
      f,
      ivory,
      [
        [-0.055, 0.39],
        [0, 0.53],
        [0, 0.285],
      ],
      0.02,
      0.07,
      0.002,
    );
    for (const side of [-1, 1]) {
      let t = box(f, silver, 0.06, 0.175, 0.094, side * 0.084, 0.292, 0.012, 0.014);
      t.rotation.z = -side * 0.86;
    }
  }
  face(p, sun, 0.204, 0.188, 0, 0, 0, 6);
  face(p, blue, 0.172, 0.143, 0, 0, 0.061, 6);
  gem(p, ice, 0, 0, 0.14, 0.143);
}
function wing(p) {
  p.rotation.set(0.085, -0.33, 0.16);
  const back = group(p, 0.07, 0.09, 0);
  back.rotation.z = 0.13;
  for (let i = 3; i >= 0; i--) {
    const feather = group(back, -0.187 + i * 0.024, 0.083 - 0.104 * i, 0.023 * i);
    feather.rotation.z = 0.46 - i * 0.238;
    feather.scale.setScalar(1 - 0.1 * i);
    const pts = [
      [0, 0.1],
      [0.236, 0.091],
      [0.705, 0.194],
      [0.616, 0.01],
      [0.402, -0.07],
      [0, -0.064],
    ];
    relief(feather, ice, pts, 0.09, -0.03, 0.029);
    relief(feather, i % 2 ? silver : ivory, pts, 0.075, 0.016, 0.018);
  }
  const boot = [
    [-0.239, 0.153],
    [0.01, 0.181],
    [-0.081, -0.187],
    [0.003, -0.331],
    [-0.12, -0.391],
    [-0.546, -0.39],
    [-0.584, -0.272],
    [-0.49, -0.205],
    [-0.32, -0.181],
  ];
  relief(p, blue, boot, 0.331, 0.056, 0.053);
  box(p, sun, 0.64, 0.082, 0.48, -0.3, -0.395, 0.05, 0.046);
  box(p, sun, 0.36, 0.125, 0.487, -0.097, 0.13, 0.06, 0.023).rotation.z = 0.145;
  box(p, honey, 0.339, 0.06, 0.471, -0.217, -0.119, 0.061, 0.012).rotation.z = 0.235;
  gem(p, grass, -0.015, 0.002, 0.341, 0.13);
}
function flask(p) {
  p.rotation.set(0.09, -0.22, 0.22);
  cyl(p, pink, 0.127, 0.185, 0.24, 0, 0.24, 0);
  cyl(p, teak, 0.133, 0.107, 0.18, 0, 0.442, 0, 10);
  torus(p, gold, 0.158, 0.046, 0, 0.355, 0);
  torus(p, sun, 0.154, 0.038, 0, 0.278, 0);
  const outline = [
    [0, -0.505],
    [-0.178, -0.374],
    [-0.37, -0.208],
    [-0.465, -0.056],
    [-0.454, 0.073],
    [-0.376, 0.17],
    [-0.235, 0.202],
    [-0.122, 0.16],
    [0, 0.048],
    [0.122, 0.16],
    [0.235, 0.202],
    [0.376, 0.17],
    [0.454, 0.073],
    [0.465, -0.056],
    [0.37, -0.208],
    [0.178, -0.374],
  ];
  relief(p, ruby, outline, 0.213, 0, 0.055);
  tube(p, pink, 0.028, [
    [-0.383, -0.103, 0.158],
    [-0.333, -0.193, 0.165],
    [-0.181, -0.334, 0.158],
    [0.007, -0.455, 0.161],
  ]);
  ball(p, ivory, 0.062, -0.278, 0.068, 0.161).scale.set(1.31, 0.65, 0.29);
  ball(p, ivory, 0.027, -0.358, -0.006, 0.166);
  for (const i of [1, -1])
    box(p, ivory, 0.096, 0.313, 0.068, 0.07, -0.146, 0.172, 0.02).rotation.z = i > 0 ? 0 : PI / 2;
}
function hammer(p) {
  p.rotation.set(0.18, -0.43, 0.68);
  cyl(p, leather, 0.09, 0.102, 0.83, 0, -0.135, 0, 12);
  for (let j = 0; j < 5; j++) torus(p, teak, 0.094, 0.017, 0, -0.217 - j * 0.059, 0).rotation.z = 0.16;
  cyl(p, gold, 0.107, 0.116, 0.085, 0, -0.556, 0, 12);
  box(p, night, 0.75, 0.379, 0.372, 0, 0.268, 0, 0.045);
  box(p, grape, 0.683, 0.332, 0.381, 0, 0.268, 0, 0.05);
  for (const x of [-0.383, 0.383]) {
    box(p, silver, 0.185, 0.442, 0.452, x, 0.275, 0, 0.053);
    box(p, sun, 0.082, 0.409, 0.4, x * 0.73, 0.275, 0, 0.021);
  }
  gem(p, ember, 0, 0.27, 0.216, 0.147);
}
function target(p) {
  p.rotation.set(0.08, 0.255, -0.205);
  face(p, leather, 0.511, 0.172);
  for (const [i, m] of [sun, red, ivory, red, ivory, ruby].entries())
    face(p, m, [0.521, 0.464, 0.353, 0.257, 0.16, 0.093][i], 0.047, 0, 0, 0.102 + 0.019 * i);
  rim(p, gold, 0.502, 0.029, 0, 0, 0.132);
  const arrow = group(p, 0, 0, 0.214);
  arrow.rotation.set(0.73, 0.38, -0.72);
  cyl(arrow, teak, 0.036, 0.036, 0.815, 0, 0.401, 0);
  cyl(arrow, honey, 0.05, 0.03, 0.177, 0, 0.081, 0);
  for (const s of [-1, 1]) {
    const plume = group(arrow);
    plume.scale.x = s;
    relief(
      plume,
      ice,
      [
        [0.01, 0.502],
        [0.148, 0.621],
        [0.169, 0.79],
        [0.014, 0.711],
      ],
      0.054,
    );
  }
  ball(arrow, yellow, 0.053, 0, 0.827, 0);
}
function rings(p) {
  p.rotation.set(0.036, -0.16, 0.54);
  for (const s of [-1, 1]) {
    const link = group(p, 0.224 * s, 0, 0);
    link.rotation.x = 0.675 * s;
    rim(link, s === 1 ? sun : gold, 0.317, 0.082);
    rim(link, honey, 0.31, 0.019, 0, 0, 0.071);
    gem(link, s === 1 ? ice : ruby, s * 0.321, 0, 0.067, 0.099);
  }
}
function purse(p) {
  p.rotation.set(0.065, -0.25, -0.155);
  lathe(
    p,
    violet,
    [
      [0, -0.457],
      [0.231, -0.461],
      [0.354, -0.423],
      [0.437, -0.283],
      [0.44, -0.144],
      [0.399, 0.025],
      [0.298, 0.169],
      [0.159, 0.284],
      [0.206, 0.371],
      [0.283, 0.487],
      [0.286, 0.516],
      [0, 0.5],
    ],
    14,
  );
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7;
    ball(p, grape, 0.113, 0.162 * Math.sin(a), 0.455, 0.162 * Math.cos(a)).scale.set(1, 0.77, 1);
  }
  for (const y of [0.241, 0.304]) torus(p, sun, 0.191, 0.041, 0, y, 0);
  tube(p, honey, 0.032, [
    [0.02, 0.268, 0.193],
    [0.26, 0.226, 0.173],
    [0.433, 0.103, 0.057],
    [0.487, -0.058, 0.159],
  ]);
  ball(p, sun, 0.071, 0.49, -0.093, 0.165);
  disc(p, 0, -0.102, 0.425, 1.427).rotation.x = 0.045;
  disc(p, 0.406, -0.347, 0.243, 1.052).rotation.y = -0.5;
}
function spear(p) {
  p.rotation.set(0.17, -0.286, -0.68);
  cyl(p, teak, 0.067, 0.065, 1.04, 0, -0.216, 0, 14);
  for (let j = 0; j < 3; j++) cyl(p, gold, 0.091, 0.092, 0.074, 0, j * 0.366 - 0.709, 0, 12);
  cyl(p, sun, 0.133, 0.078, 0.199, 0, 0.117, 0, 12);
  relief(
    p,
    ruby,
    [
      [-0.088, 0.03],
      [-0.265, -0.05],
      [-0.424, -0.032],
      [-0.54, -0.208],
      [-0.323, -0.155],
      [-0.266, -0.224],
      [-0.108, -0.093],
    ],
    0.051,
  );
  const blade = [
    [0, 0.077],
    [-0.181, 0.298],
    [0, 0.808],
    [0.181, 0.298],
  ];
  relief(p, silver, blade, 0.126, 0, 0.025);
  relief(p, ivory, blade.slice(0, 3), 0.038, 0.071, 0.008);
  gem(p, grass, 0, 0.257, 0.111, 0.111);
}
function flame(p) {
  p.rotation.set(0.01, -0.365, -0.03);
  const fire = [
    [-0.138, -0.484],
    [-0.333, -0.383],
    [-0.406, -0.201],
    [-0.379, 0.01],
    [-0.175, 0.339],
    [-0.15, 0.064],
    [0.029, 0.302],
    [0.001, 0.575],
    [0.222, 0.355],
    [0.244, 0.034],
    [0.333, 0.151],
    [0.453, -0.176],
    [0.387, -0.337],
    [0.18, -0.481],
  ];
  relief(p, ruby, fire, 0.142, 0, 0.047);
  const f = group(p, 0, -0.071, 0.139);
  f.scale.set(0.847, 0.76, 0.53);
  relief(f, ember, fire, 0.13, 0, 0.021);
  const t = group(p, 0, -0.203, 0.193);
  t.scale.set(0.464, 0.47, 0.77);
  relief(t, yellow, fire, 0.09, 0, 0.03);
  for (const s of [-1, 1]) lens(p, ember, s * 0.373, 0.353 - 0.1 * s, 0.003, 0.075).rotation.z = 0.36;
}
function shield(p) {
  p.rotation.set(0.025, -0.36, -0.08);
  const plate = [
    [0, 0.557],
    [-0.232, 0.451],
    [-0.489, 0.395],
    [-0.427, -0.076],
    [-0.268, -0.359],
    [0, -0.551],
    [0.268, -0.359],
    [0.427, -0.076],
    [0.489, 0.395],
    [0.232, 0.451],
  ];
  relief(p, honey, plate, 0.181, 0, 0.035);
  relief(p, sun, plate, 0.138, 0.059, 0.024);
  const center = group(p, 0, 0, 0.146);
  center.scale.set(0.814, 0.814, 0.424);
  relief(center, blue, plate, 0.067, 0, 0.035);
  relief(center, grape, plate.slice(0, 6), 0.04, 0.045, 0.009);
  for (const s of [-1, 1]) ball(p, yellow, 0.028, 0.39 * s, 0.314, 0.161, 12);
  relief(
    p,
    gold,
    [
      [-0.257, 0.13],
      [-0.117, 0.035],
      [0, 0.231],
      [0.117, 0.035],
      [0.257, 0.13],
      [0.178, -0.167],
      [-0.178, -0.167],
    ],
    0.077,
    0.201,
    0.014,
  );
  gem(p, ruby, 0, -0.015, 0.253, 0.061);
}
function trophy(p) {
  p.rotation.set(0.094, -0.14, -0.095);
  const velvet = ball(p, ruby, 0.52, 0, 0.141, 0, 48);
  velvet.scale.y = 0.7;
  const band = [
    [0.38, -0.276],
    [0.477, -0.28],
    [0.51, -0.247],
    [0.536, -0.13],
    [0.556, -0.073],
    [0.553, 0.039],
    [0.508, 0.046],
    [0.409, -0.242],
    [0.38, -0.276],
  ];
  lathe(p, gold, band, 56);
  lathe(
    p,
    sun,
    [
      [0.482, -0.243],
      [0.533, -0.223],
      [0.539, -0.119],
      [0.505, -0.103],
    ],
    56,
  );
  for (const [r, y, t, m] of [
    [0.498, -0.267, 0.046, sun],
    [0.525, -0.084, 0.038, honey],
    [0.546, -0.046, 0.03, yellow],
  ])
    torus(p, m, r, t, 0, y, 0, 56);
  for (let i = 0; i < 8; i++) {
    const rot = group(p);
    rot.rotation.y = (i * PI) / 4;
    const spike = group(rot, 0, 0.007, 0.51);
    spike.rotation.x = 0.32;
    spike.scale.y = i % 2 ? 0.83 : 1;
    relief(
      spike,
      honey,
      [
        [-0.22, -0.003],
        [-0.141, 0.135],
        [0, 0.515],
        [0.14, 0.135],
        [0.22, -0.003],
      ],
      0.096,
      0,
      0.032,
    );
    relief(
      spike,
      sun,
      [
        [-0.192, 0.034],
        [-0.106, 0.151],
        [0, 0.481],
        [0.106, 0.151],
        [0.192, 0.034],
      ],
      0.064,
      0.051,
      0.021,
    );
    relief(
      spike,
      yellow,
      [
        [-0.125, 0.058],
        [0, 0.424],
        [0, 0.058],
      ],
      0.025,
      0.097,
      0.003,
    );
    ball(spike, sun, 0.07, 0, 0.521, 0);
    ball(spike, ivory, 0.021, -0.024, 0.546, 0.06);
    if (i % 2 === 0) gem(spike, i === 0 ? ice : ruby, 0, 0.139, 0.113, i === 0 ? 0.178 : 0.116);
    else gem(spike, ruby, 0, 0.125, 0.102, 0.094);
  }
  for (let i = 0; i < 24; i++) {
    const f = group(p);
    f.rotation.y = (i * TAU) / 24;
    if (i % 3 === 0) gem(f, i % 2 ? ice : ruby, 0, -0.169, 0.539, 0.061);
    else ball(f, ivory, 0.032, 0, -0.168, 0.542);
  }
}
const items = {
  steel: sword,
  coin: chest,
  frost: crystal,
  wind: wing,
  vigor: flask,
  forge: hammer,
  aim: target,
  bond: rings,
  tax: purse,
  spear,
  flame,
  guard: shield,
  trophy,
};
export function collectible(id) {
  const fig = new T.Group();
  items[id](fig);
  return fig;
}

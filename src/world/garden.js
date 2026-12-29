import { PI, TAU, seedRandom } from '../models.js';
import { Clay, tint, blend, clamp, choose } from './sculpt.js';
const { sin, cos, hypot, min, max, abs } = Math;
export function makeGarden(parent, land, wind) {
  const { t, height, river, wide, waterY, door, keep, lane, rDistance, occlusion } = land;
  const rock = new Clay(),
    forest = new Clay(),
    ground = new Clay(),
    blooms = new Clay();
  const rand = seedRandom(362 + land.t.id.length * 31);
  const ice = t.id === 'ice',
    heat = t.id === 'forge';
  const tintAtTree = () => choose(rand, t.pines);
  const clear = (x, z) =>
    min(
      rDistance(x, z),
      max(abs(x), abs(z)) - 4.37,
      hypot(x + 4.94, z - door) - 0.65,
      hypot(x - 4.9, z - keep) - 0.7,
    );
  function boulder(x, z, size, h = 0.84, baseY = height(x, z), moss = rand() < 0.49) {
    const c = choose(rand, t.stone),
      n = 5 + Math.floor(rand() * 3);
    const shift = (rand() - 0.5) * size * 0.6,
      theta = rand() * 3,
      ry = size * h;
    const uneven = Array.from({ length: n }, () => [0.77 + rand() * 0.32, (rand() - 0.52) * ry * 0.19]);
    const color = tint(c, 0.74 + rand() * 0.39);
    const roof = moss ? (ice ? 0xf9fcff : heat ? 0x764969 : 0x9acf2d) : tint(color, 1.21);
    rock.turn(
      x,
      z,
      [
        [baseY - ry * 0.37, size * 0.88, tint(c, 0.54)],
        [baseY + 0.32 * ry, size, color],
        [baseY + 0.78 * ry, size * 0.77, color, shift * 0.7],
        [baseY + ry, size * (0.37 + rand() * 0.26), roof, shift],
      ],
      n,
      theta,
      0.79 + rand() * 0.31,
      (i) => uneven[i],
    );
    occlusion.push([x, z, size * 1.12, 0.66]);
  }
  function spike(x, z, r, h, dx, dz, c) {
    const y = height(x, z);
    rock.turn(
      x,
      z,
      [
        [y - 0.11, r, tint(c, 0.48)],
        [y + 0.2 * h, r * 1.04, c, dx * 0.2, dz * 0.2],
        [y + 0.79 * h, r * 0.83, blend(c, 0xffffff, 0.16), dx * 0.74, dz * 0.74],
        [y + h, 0.009, blend(c, 0xffffff, 0.78), dx, dz],
      ],
      6,
      x,
      0.8,
      (i) => [1, 0, i % 2 ? 1 : 0.64],
    );
  }
  function stones(x, z, r) {
    const crystal = ice ? 0x19dbff : heat ? 0xff5421 : 0x54e8ec;
    for (let j = 0; j < 7; j++) {
      const a = rand() * TAU,
        d = r * (0.32 + 0.34 * rand()),
        s = r * (0.13 + 0.095 * rand());
      spike(
        x + sin(a) * d,
        z + cos(a) * d,
        s,
        r * (0.66 + rand() * 0.65),
        sin(a) * r * 0.34,
        cos(a) * r * 0.34,
        crystal,
      );
    }
    spike(x, z, r * 0.26, 1.62 * r, -0.28 * r, 0.03, crystal);
    occlusion.push([x, z, r, 0.61]);
  }
  function pine(x, z, s, short = false) {
    const y = height(x, z),
      [deep, light] = tintAtTree(),
      lateral = s * (rand() - 0.5) * 0.11;
    const spread = (short ? 0.36 : 0.29) * s * (0.87 + 0.28 * rand());
    forest.turn(
      x,
      z,
      [
        [y - s * 0.09, 0.109 * s, tint(t.bark, 0.65)],
        [y + s * 0.11, 0.068 * s, t.bark],
        [y + s * 0.54, 0.047 * s, tint(t.bark, 0.8)],
      ],
      7,
      x,
    );
    const tiers = short ? 3 : 4;
    for (let i = 0; i < tiers; i++) {
      const part = i / (tiers - 1),
        a = rand() * PI;
      const base = y + s * (0.155 + part * 0.474);
      const h = s * (0.38 + 0.06 * rand() - part * 0.021),
        radius = spread * (1 - part * 0.41);
      const dark = blend(deep, light, part * 0.27),
        mint = blend(deep, light, 0.72 + part * 0.24);
      const dx = lateral * (0.36 + part * 0.64);
      const jagged = (k, j, angle) => {
        const needle = k % 2 ? -1 : 1;
        return [
          1 + 0.074 * needle + 0.072 * sin(3 * angle + z),
          j < 2 ? (-0.061 * needle + 0.031 * sin(x + angle * 4)) * h : 0,
          1 + sin(angle * 4) * 0.09,
        ];
      };
      forest.turn(
        x + dx,
        z,
        [
          [base - h * 0.05, radius * 0.32, tint(dark, 0.64), 0, 0, 0.009],
          [base, radius, dark, 0, 0, 0.016],
          [base + h * 0.245, radius * 0.81, mint, 0, 0, 0.032],
          [base + h * 0.71, radius * 0.325, mint, dx * 0.093, 0, 0.044],
          [base + h, radius * 0.026, light, dx * 0.15, 0, 0.061],
        ],
        12,
        a,
        1,
        jagged,
        false,
      );
      if (ice) {
        forest.turn(
          x + dx,
          z,
          [
            [base + h * 0.19, radius * 0.91, 0x8dbbf7, 0, 0, 0.03],
            [base + h * 0.32, radius * 0.815, 0xf2fbff, 0, 0, 0.03],
            [base + h * 0.78, radius * 0.28, 0xffffff, dx * 0.09, 0, 0.044],
            [base + h * 1.04, radius * 0.027, 0xe8f7ff, dx * 0.14, 0, 0.06],
          ],
          12,
          a,
          1,
          jagged,
          false,
        );
      }
    }
    occlusion.push([x, z, spread * 1.11, 0.76]);
  }
  function tuft(x, y, z, s, c1, c2) {
    const angle = rand() * TAU;
    for (let i = 0; i < 5; i++) {
      const a = angle + i * 2.39,
        k = s * (0.39 + rand() * 0.62),
        width = k * (0.095 + rand() * 0.12),
        v = sin(a),
        w = cos(a),
        lean = rand() * 0.79 + 0.16;
      const l = ground.v(x - width * w, y - 0.025, z + width * v, c1),
        r = ground.v(x + width * w, y - 0.025, z - width * v, c1);
      const edge = ground.v(x + k * v * lean, y + k, z + k * w * lean, c2, 0.04);
      ground.tri(l, r, edge);
    }
  }
  function lobe(x, y, z, s, c, l, n = 7) {
    const squish = 0.71 + rand() * 0.23;
    forest.turn(
      x,
      z,
      [
        [y - s * 0.58, s * 0.55, tint(c, 0.56), 0, 0, 0.022],
        [y - s * 0.2, s * 0.91, c, 0, 0, 0.037],
        [y + s * 0.21, s, blend(c, l, 0.52), 0, 0, 0.058],
        [y + s * 0.57, s * 0.81, l, 0, 0, 0.062],
        [y + s * 0.83, s * 0.33, tint(l, 1.095), 0, 0, 0.072],
      ],
      n,
      x + y,
      squish,
      (i, j, a) => [1 + 0.075 * sin(a * 3 + 12 * z), s * 0.073 * cos(a * 3 + y), 1],
    );
  }
  function oak(x, z, s) {
    const y = height(x, z),
      [deep, sun] = choose(rand, t.leaves);
    const offset = 0.145 * s * sin(x + z);
    forest.turn(
      x,
      z,
      [
        [y - 0.13 * s, 0.152 * s, tint(t.bark, 0.5)],
        [y + 0.094 * s, 0.104 * s, t.bark],
        [y + 0.31 * s, 0.074 * s, t.bark, -offset * 0.44],
        [y + 0.563 * s, 0.052 * s, t.bark, offset * 0.24],
        [y + 0.83 * s, 0.012 * s, t.bark, offset],
      ],
      8,
    );
    for (let k = 0; k < 5; k++) {
      const a = (TAU * k) / 5 + z,
        dx = sin(a) * s * 0.245,
        dz = cos(a) * s * 0.21;
      const h = y + s * (0.54 + rand() * 0.19);
      forest.beam(
        [x - offset * 0.34, y + 0.35 * s, z],
        [x + dx, h, z + dz],
        0.066 * s,
        0.021 * s,
        t.bark,
        tint(t.bark, 0.72),
      );
      lobe(x + dx, h, z + dz, s * (0.168 + 0.078 * rand()), deep, blend(deep, sun, 0.49 + 0.4 * rand()));
    }
    lobe(x + offset, y + 0.78 * s, z, s * 0.323, deep, sun, 9);
    lobe(x + offset - 0.14 * s, y + s * 0.844, z + 0.1 * s, s * 0.16, blend(deep, sun, 0.3), sun);
    occlusion.push([x, z, s * 0.48, 0.74]);
  }
  function bush(x, z, r) {
    const y = height(x, z);
    const [c, l] = choose(rand, t.leaves);
    lobe(x, y + r * 0.49, z, r, c, l);
    lobe(x + r * 0.68, y + r * 0.25, z + r * 0.39, r * 0.64, c, l);
    lobe(x - r * 0.69, y + r * 0.29, z + r * 0.21, r * 0.56, c, blend(c, l, 0.85));
    occlusion.push([x, z, r * 1.29, 0.56]);
  }
  function mushroom(x, z, s) {
    const y = height(x, z);
    blooms.turn(
      x,
      z,
      [
        [y - 0.02, s * 0.235, 0xb9975a],
        [y + s * 0.67, s * 0.17, 0xffeee0],
      ],
      6,
    );
    blooms.turn(
      x,
      z,
      [
        [y + s * 0.57, s * 0.51, 0xffbb95],
        [y + s * 0.71, s * 0.665, 0xe43429],
        [y + s, s * 0.472, 0xfa4931],
        [y + s * 1.16, s * 0.154, 0xff7553],
      ],
      9,
      x,
      0.87,
    );
    for (let j = 0; j < 4; j++) {
      const a = rand() * TAU;
      blooms.dot(
        x + sin(a) * s * 0.36,
        y + s * 1.058,
        z + cos(a) * s * 0.316,
        s * 0.1,
        0xfff0b5,
        0.46,
        0.91,
        4,
      );
    }
  }
  function flowers(x, z, r) {
    const petals = choose(rand, t.flowers);
    for (let i = 0; i < 3 + rand() * 3; i++) {
      const a = rand() * TAU,
        d = r * rand(),
        cx = x + d * cos(a),
        cz = z + d * sin(a),
        s = 0.023 + rand() * 0.036;
      const y = height(cx, cz) + s * 2.39;
      for (let j = 0; j < 5; j++) {
        const q = (TAU * j) / 5;
        blooms.dot(cx + s * sin(q), y + s * 0.4, cz + s * cos(q), s * 0.8, petals, 0.71, 0.95, 4);
      }
      blooms.dot(cx, y + s * 0.59, cz, s * 0.66, 0xffdf36, 0.81, 1, 4);
      tuft(cx, y - s * 2.46, cz, s * 3.2, t.low, t.light);
    }
  }
  // A rim of cut granite blocks supports the wooden board above the grass.
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 13; j++) {
      const x = -4.05 + j * 0.68,
        z = 4.315;
      const a = (i * PI) / 2,
        c = cos(a),
        s = sin(a);
      rock.block(
        x * c + z * s,
        -0.512,
        z * c - x * s,
        0.651 + rand() * 0.016,
        0.305,
        0.32,
        tint(t.stone[1], 0.74 + rand() * 0.25),
        a,
        0.047,
      );
    }
  }
  // The taller masses are composed by hand so the silhouette frames the chessmen.
  const groves = [
    [-6.65, -4.24, 2.52],
    [-5.65, -5.04, 1.82],
    [-7.6, -4.1, 2.14],
    [-7.9, -1.27, 2.48],
    [-6.94, 0.13, 1.87],
    [-7.8, 1.21, 2.35],
    [-6.93, 2.08, 1.5],
    [-5.76, 3.8, 1.62],
    [-6.49, 4.52, 2.33],
    [-5.99, 5.51, 2.07],
    [-5.21, 5.05, 1.17],
    [5.06, -4.83, 1.8],
    [5.41, -3.64, 1.58],
    [4.86, -6.32, 2.18],
    [7.83, -5.02, 2.29],
    [5.04, -1.58, 1.38],
    [8.32, -0.61, 1.51],
    [7.6, 2.21, 2.39],
    [6.58, 4.12, 2.27],
    [5.9, 5.15, 1.85],
    [5.09, 4.79, 1.56],
    [4.41, 5.31, 1.31],
    [-4.53, 5.76, 1.47],
    [-4.18, -5.53, 1.36],
    [-3.79, -6.16, 1.6],
    [3.77, -5.56, 1.16],
    [3.1, -6.56, 1.88],
  ];
  for (const [x, z, s] of groves) if (clear(x, z) > 0.29 && lane(x, z) < 0.62) pine(x, z, s);
  const oakSites = [
    [-7.24, -1.83, 2.18],
    [-5.754, ice ? -3.3 : 0.13, ice ? 1.2 : 1.44],
    [-7.38, 3.45, 2.2],
    [5.13, -2.61, 1.52],
    [7.83, 1.04, 2.37],
    [6.47, 5.22, 1.98],
    [-2.8, -5.24, 1.34],
    [1.6, -5.54, 1.61],
    [3.5, 5.49, 1.49],
  ];
  for (const [x, z, s] of oakSites) if (clear(x, z) > 0.46 && lane(x, z) < 0.18) oak(x, z, s);
  for (let i = 0; i < 178; i++) {
    const x = (rand() - 0.5) * 28,
      z = rand() * 22 - 14;
    if ((abs(x) < 8.6 && z > -6.7 && z < 6.45) || clear(x, z) < 0.44) continue;
    const s = 1 + rand() * 2.36;
    if (z > 6) pine(x, z, s * 0.58, true);
    else if (rand() < 0.71) pine(x, z, s);
    else oak(x, z, s);
  }
  for (let i = 0; i < 100; i++) {
    const x = (rand() - 0.5) * 19,
      z = rand() * 15 - 8;
    if (clear(x, z) < 0.19 || lane(x, z) > 0.25) continue;
    if (abs(x) < 6.8 && x < 0 && z > -0.95 && z < 2.8) continue;
    if (abs(x) < 2 && z < -4.3 && z > -6.4) continue;
    if (rand() > 0.46) bush(x, z, 0.16 + rand() * 0.25);
    else boulder(x, z, 0.15 + rand() * 0.48);
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 33; i++) {
      const z = -6.4 + 0.373 * i + rand() * 0.19,
        side = j === 0 ? -1 : 1;
      const x = river(z) + side * (wide(z) + rand() * 0.31 - 0.08);
      if (x < 4.8 || hypot(x - 4.8, z - keep) < 0.93) continue;
      const s = 0.118 + rand() * 0.29,
        h = waterY(z);
      boulder(x, z, s, 1.06, Math.max(h - 0.07, height(x, z) - 0.06), rand() < 0.5);
      if (rand() < 0.45) tuft(x + side * 0.31, height(x + side * 0.31, z), z, s * 0.82, t.low, t.light);
    }
  for (const zz of [-2.57, -5.91]) {
    for (const side of [-1, 1]) {
      const x = river(zz) + side * (wide(zz) * 0.95);
      for (let i = 0; i < 3; i++) {
        const y = waterY(zz + 0.63),
          r = 0.46 + rand() * 0.19;
        boulder(x + i * 0.32 * side, zz + 0.31 - rand() * 0.48, r, 2.91 + rand() * 0.95, y, true);
      }
    }
  }
  if (ice || heat) {
    for (const [x, z, s] of [
      [-5.8, 2.81, 0.59],
      [-6.1, -3.7, 0.74],
      [5.45, -1, 0.54],
      [4.89, 4, 0.72],
      [-2.8, -5.6, 0.59],
      [3.59, -4.91, 0.4],
    ])
      if (clear(x, z) > 0.29) stones(x, z, s);
  }
  for (let i = 0; i < 6; i++)
    boulder(-7.3 + rand() * 0.32, -3.48 + i * 0.69, 0.51 + rand() * 0.37, 1.2 + rand(), -0.27);
  for (let i = 0; i < 770; i++) {
    const x = rand() * 18 - 9,
      z = rand() * 14.1 - 7.5;
    if (clear(x, z) < 0.12 || lane(x, z) > 0.72) continue;
    const y = height(x, z);
    if (y < waterY(z) - 0.26 && x > 5) continue;
    tuft(
      x,
      y,
      z,
      0.086 + rand() * 0.2,
      t.low,
      choose(rand, [t.light, t.base, ice ? 0xb9ffff : heat ? 0xf6814d : 0xceed44]),
    );
  }
  for (let i = 0; i < 47; i++) {
    const x = rand() * 17 - 8.5,
      z = rand() * 12 - 6;
    if (clear(x, z) < 0.31 || lane(x, z) > 0.43) continue;
    if (rand() < 0.22 && !ice && !heat) {
      mushroom(x, z, 0.22);
      mushroom(x + 0.21, z - 0.12, 0.13);
    } else flowers(x, z, 0.28);
  }
  if (!ice && !heat) {
    for (const [x, z] of [
      [-5.02, 3.74],
      [-6.26, -0.77],
      [5.3, 1.1],
      [4.22, 4.72],
      [-3.18, 5.13],
    ]) {
      mushroom(x, z, 0.29);
      mushroom(x - 0.211, z + 0.12, 0.19);
      mushroom(x + 0.18, z - 0.09, 0.13);
    }
  }
  rock.mesh(parent);
  forest.mesh(parent, { sway: wind });
  ground.mesh(parent, { sway: wind, cast: false, double: true });
  blooms.mesh(parent, { cast: false });
  return { boulder, pine };
}

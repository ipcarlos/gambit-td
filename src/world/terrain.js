import * as T from 'three';
import { seedRandom, texture } from '../models.js';
import { Clay, tint, blend, clamp, ease } from './sculpt.js';

export const worlds = [
  {
    id: 'vale',
    base: 0x81d435,
    low: 0x209648,
    light: 0xbcec39,
    bank: 0x2d953d,
    dirt: 0xf8c374,
    earth: 0xa66438,
    stone: [0x8390a5, 0xa7a8a4, 0x7687a5, 0x827c92],
    bark: 0x915035,
    water: 0x17c2ec,
    foam: 0xb0f9ff,
    pines: [
      [0x0c7772, 0x47c547],
      [0x14776b, 0x6eda33],
      [0x116060, 0x3aad56],
      [0x315e45, 0xa2e638],
    ],
    leaves: [
      [0x37902f, 0xbce939],
      [0x267d45, 0x8cdf28],
      [0xe45b25, 0xffcf2e],
      [0x158c60, 0x60de36],
    ],
    flowers: [0xff4878, 0xffce29, 0xfffffa, 0xb573ff],
    roof: 0x1870df,
    trim: 0xfdd978,
    tile: [0xffe399, 0x53b94e],
    road: 0xf5ab51,
    wood: 0xa95122,
    sky: 0x7ed7f5,
  },
  {
    id: 'ice',
    base: 0xb9e8ff,
    low: 0x5ca7dc,
    light: 0xffffff,
    bank: 0x5ab1dd,
    dirt: 0xa0c0dc,
    earth: 0x496b9d,
    stone: [0x717eac, 0x647cc0, 0x7183b3, 0x6494ad],
    bark: 0x795b59,
    water: 0x1878d8,
    foam: 0x99f4ff,
    pines: [
      [0x14678c, 0x2ab9bc],
      [0x304884, 0x04aacc],
      [0x126396, 0x45b2a1],
    ],
    leaves: [
      [0x6e4699, 0xc799e9],
      [0x2a88b4, 0x9efdff],
    ],
    flowers: [0x53ffff, 0xf493ff, 0xd7d5ff],
    roof: 0x6750d8,
    trim: 0xffe478,
    tile: [0xfdf6cc, 0x43a7d9],
    road: 0xf4af62,
    wood: 0x5f4280,
    sky: 0xbfe9ff,
  },
  {
    id: 'forge',
    base: 0x865991,
    low: 0x463773,
    light: 0xc57663,
    bank: 0xd0562c,
    dirt: 0xc88059,
    earth: 0x633156,
    stone: [0x493864, 0x5a4063, 0x4e3e73, 0x704056],
    bark: 0x65303b,
    water: 0xff8024,
    foam: 0xffeb64,
    pines: [
      [0x802340, 0xf33e19],
      [0x961144, 0xff7b1f],
      [0xaf1e24, 0xff9618],
    ],
    leaves: [
      [0xe53519, 0xffb028],
      [0xa92339, 0xff713b],
      [0x941b44, 0xff475f],
    ],
    flowers: [0xffd75e, 0xff8830, 0xff4332],
    roof: 0xe44327,
    trim: 0xffc138,
    tile: [0xffd287, 0x9256ba],
    road: 0xe88e41,
    wood: 0x763449,
    sky: 0xcf7cbb,
  },
];
const { sin, cos, hypot, abs, max, min } = Math;
export function terrainFor(game) {
  const t = worlds[game.map % worlds.length];
  const door = game.path[0].y - 3.5,
    keep = game.path.at(-1).y - 3.5;
  const river = (z) => 6.57 + 0.39 * sin(z * 1.12 - 0.72) + 0.13 * sin(z * 2.7 + 0.3) + max(0, z - 3) * 0.52;
  const waterY = (z) =>
    -0.865 + 1.66 * ease(-2.26, -2.61, z) + 1.4 * ease(-5.4, -5.95, z) - 0.48 * ease(3.48, 3.8, z);
  const wide = (z) =>
    0.79 + 0.14 * sin(z * 1.77) + 0.12 * sin(z * 2.95) + 0.25 * ease(-1.6, -2.2, z) + 0.55 * ease(2, 5, z);
  const ramp = (x, z) => ease(4.39, 5.75, x) + 0;
  const rDistance = (x, z) => abs(x - river(z)) - wide(z);
  function height(x, z) {
    const outside = max(abs(x), abs(z)) - 4.34;
    if (outside < 0) return -0.54;
    const dist = rDistance(x, z),
      channel = 1 - ease(-0.16, 0.33, dist);
    const field =
      0.09 * sin(x * 2 + z) +
      0.065 * sin(x * 1.3 - z * 3.79) +
      0.035 * sin(z * 6 + x * 5) +
      0.2 * sin(x * 1.4 - z * 0.9);
    const far = ease(4.85, 7.3, -z) * (0.77 + 0.27 * cos(x * 1.68));
    const hills =
      ease(6, 10, abs(x)) * (1.9 + 0.68 * sin(z * 1.31 + x * 0.94)) +
      ease(7.7, 12.4, -z) * (2.2 + 0.49 * cos(x * 1.78 + z));
    const plateau = 0.27 * ease(5.2, 5.7, -x) + 1.14 * ease(6.7, 7.21, -x) * (0.7 + 0.3 * cos(z * 1.83));
    const brook = (waterY(z) + 0.865) * ramp(x, z);
    const main = -0.54 + ease(0, 1.3, outside) * (field + far + hills + plateau) + brook;
    let y = main * (1 - channel) + (waterY(z) - 0.2) * channel;
    // Leave the two battlements level on the cliff lip.
    const foundation = ease(0.66, 1.18, min(hypot(x - 4.77, z - keep), hypot(x + 4.8, z - door)));
    return -0.54 + (y + 0.54) * foundation;
  }
  function lane(x, z) {
    const trail = abs(z - door + 0.62 * sin((x + 4.5) * 1.3));
    const east = abs(z - (keep * 0.72 + sin((x - 4.7) * 1.88) * 0.32));
    return (
      max(1 - ease(0.19, 0.62, trail) * 1, 0) * ease(4.35, 5, -x) +
      (1 - ease(0.2, 0.48, east)) * ease(4.18, 5, x)
    );
  }
  return { t, door, keep, river, waterY, wide, rDistance, height, lane, occlusion: [] };
}
function terrainTexture() {
  const rand = seedRandom(3827);
  const map = texture(256, (c) => {
    c.fillStyle = '#fafafa';
    c.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8000; j++) {
      const x = rand() * 256,
        y = rand() * 256;
      c.fillStyle = rand() < 0.55 ? '#65728315' : '#f9ffb915';
      c.fillRect(x, y, 0.5 + rand() * 2, 0.4 + rand() * 3);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
// Sample denser geometry along the little river and the paths that touch the
// board, reserving coarse steps for the slopes visible on ultra-wide displays.
function coords(lo, hi, m) {
  const result = [];
  for (let a = lo; a < hi; a += abs(a) < m ? 0.105 : abs(a) < m + 3 ? 0.26 : 0.9) result.push(a);
  return result;
}
export function sculptGround(parent, land) {
  const { t, height, lane, rDistance, occlusion } = land;
  const rand = seedRandom(3532),
    clay = new Clay();
  const uv = [],
    xx = coords(-32, 32, 8.8),
    zz = coords(-34, 16, 6.6);
  const cells = new Map();
  for (const [x, z, r, d] of occlusion) {
    const b = 1.5 * r;
    for (let i = Math.floor(x - b); i <= x + b; i++)
      for (let j = Math.floor(z - b); j <= z + b; j++) {
        const k = i + j * 1000;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push([x, z, r, d]);
      }
  }
  for (let j = 0; j < zz.length; j++)
    for (let i = 0; i < xx.length; i++) {
      const x = xx[i] + (0.5 - rand()) * 0.05,
        z = zz[j] + (0.5 - rand()) * 0.045;
      const y = height(x, z);
      const h =
        0.38 +
        0.1 * cos(z * 1.2 - x) +
        0.18 * sin(2.9 * x + z * 2.32) +
        0.13 * sin(x * 4.2 + 5.33 * z) +
        0.045 * sin(z * 15 - x * 8) +
        rand() * 0.1;
      let color =
        h < 0.32 ? blend(t.low, t.base, clamp(h / 0.32)) : blend(t.base, t.light, clamp((h - 0.32) / 0.56));
      const near = clamp(1 - abs(rDistance(x, z)) / 0.68);
      color = blend(color, t.bank, near * 0.71);
      const path = clamp(lane(x, z) + (rand() - 0.5) * 0.11) * ease(0.02, 0.2, rDistance(x, z));
      color = blend(color, t.dirt, path);
      if (abs(height(x + 0.1, z) - y) + abs(height(x, z + 0.1) - y) > 0.15) {
        color = blend(t.stone[0], t.stone[1], rand() * 0.84);
      }
      const d = max(abs(x), abs(z)) - 4.37;
      let ao = 0.91 + 0.09 * rand();
      ao *= 0.53 + 0.47 * ease(0.06, 0.68, d);
      const objects = cells.get(Math.floor(x) + 1000 * Math.floor(z));
      if (objects)
        for (const obj of objects) {
          const r2 = ((x - obj[0]) ** 2 + (z - obj[1]) ** 2) / obj[2] ** 2;
          if (r2 < 2.1) ao *= 1 - obj[3] * Math.max(0, 1 - r2 * 0.51) ** 2;
        }
      const k = clay.v(x, y, z, tint(color, clamp(ao, 0.23, 1.05)));
      uv.push(x * 0.56, z * 0.56);
      if (i && j && (abs(x) > 3.92 || abs(z) > 3.92)) clay.quad(k - 1 - xx.length, k - 1, k, k - xx.length);
    }
  const mesh = clay.mesh(parent, { cast: false });
  mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.material.map = terrainTexture();
  return mesh;
}

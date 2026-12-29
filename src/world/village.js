import * as T from 'three';
import { group, ball, flat, PI, TAU } from '../models.js';
import { Clay, tint } from './sculpt.js';

const { sin, cos, abs } = Math;
const pine = 0x9d4824,
  bark = 0x5b2542,
  straw = 0xffac41,
  sun = 0xffda52,
  pearl = 0xfff0bc,
  white = 0xf5ffff,
  coal = 0x33244b,
  iron = 0x6463a1,
  scarlet = 0xe0203c,
  mint = 0x12c6ad;
const edge = 0x5c2e31;

// Small buildings sit on a plinth to follow the irregular contour of the cliff.
function plot(parent, land, x, z, size, angle) {
  const site = group(parent, x, land.height(x, z) + 0.075, z);
  site.rotation.y = angle;
  site.scale.setScalar(size);
  land.occlusion.push([x, z, 0.88 * size, 0.85]);
  return site;
}
function footing(c, stone, grass) {
  c.turn(
    0,
    0,
    [
      [-0.56, 0.68, tint(stone, 0.55)],
      [-0.087, 0.81, stone],
      [0.016, 0.759, grass],
      [0.042, 0.69, grass],
    ],
    10,
    0.23,
    0.91,
  );
}
function door(c, x, y, z, w, h, mat, glow = false) {
  c.block(x, y, z, w, h, 0.067, bark);
  c.block(x, y, z + 0.04, w * 0.78, h * 0.86, 0.049, mat);
  for (let i = -1; i <= 1; i++)
    c.block(x + i * w * 0.236, y, z + 0.068, 0.019, h * 0.83, 0.016, tint(mat, 0.59));
  if (glow) c.block(x, y, z + 0.063, w * 0.91, h * 0.14, 0.028, edge);
  else c.dot(x + w * 0.23, y, z + 0.084, 0.038, sun);
  c.block(x, y - h * 0.51, z + 0.021, w * 1.14, 0.046, 0.16, glow ? pine : 0xbb776a);
}
function windmill(base, moving, land, x, z) {
  const size = 0.96,
    a = 0.29;
  const c = new Clay(),
    site = plot(base, land, x, z, size, a);
  footing(c, 0x93664b, 0x89c638);
  c.turn(
    0,
    0,
    [
      [0.02, 0.512, edge],
      [0.19, 0.55, 0xd18c58],
      [0.25, 0.513, pearl],
      [0.86, 0.391, pearl],
      [1.16, 0.41, pearl],
    ],
    14,
  );
  for (const [h, r] of [
    [0.19, 0.556],
    [0.81, 0.44],
    [1.12, 0.481],
  ])
    c.turn(
      0,
      0,
      [
        [h, r, bark],
        [h + 0.055, r, pine],
      ],
      14,
    );
  for (let i = 0; i < 8; i++) {
    const u = (TAU * (i + 0.5)) / 8;
    c.beam(
      [sin(u) * 0.504, 0.2, cos(u) * 0.504],
      [sin(u) * 0.387, 1.14, cos(u) * 0.387],
      0.05,
      0.037,
      pine,
      bark,
      5,
    );
  }
  door(c, 0, 0.4, 0.455, 0.293, 0.407, 0xc26c24);
  for (const s of [-1, 1]) door(c, 0.31 * s, 0.622, 0.243, 0.113, 0.148, sun, true);
  for (let i = 0; i < 3; i++) {
    const r = 0.598 - i * 0.165,
      h = 1.15 + 0.183 * i;
    c.turn(
      0,
      0,
      [
        [h, r * 0.91, bark],
        [h + 0.033, r, 0x9a1230],
        [h + 0.088, r, scarlet],
        [h + 0.236, r - 0.2, 0xff5726],
      ],
      14,
    );
  }
  c.turn(
    0,
    0,
    [
      [1.71, 0.156, scarlet],
      [1.829, 0.054, sun],
    ],
    10,
  );
  c.dot(0, 1.854, 0, 0.074, sun);
  c.beam([0, 1.132, 0], [0, 1.132, 0.706], 0.101, 0.105, bark, straw);
  c.mesh(site);
  const sails = group(moving, x, site.position.y, z);
  sails.rotation.y = a;
  sails.scale.setScalar(size);
  const axle = group(sails, 0, 1.132, 0.729);
  const wings = new Clay();
  for (let i = 0; i < 4; i++) {
    const rad = (i * PI) / 2,
      s = sin(rad),
      co = cos(rad);
    const p = (u, v, w = 0) => [u * co + v * s, v * co - u * s, w];
    wings.beam(p(0, 0), p(0, 1.01), 0.049, 0.025, bark, pine, 6);
    wings.beam(p(0.229, 0.971), p(0.119, 0.324), 0.017, 0.02, pine);
    for (let j = 0; j < 6; j++) {
      const y = 0.32 + 0.109 * j;
      const w = 0.103 + 0.019 * j;
      const first = wings.points.length;
      wings.block(
        ...p(w * 0.544, y + 0.057, 0.009),
        w,
        0.105,
        0.043,
        j === 5 || j === 1 ? 0xf96132 : pearl,
        0,
        0.008,
      );
      // A blade lies in the vertical plane. Turn its beveled slats around the spindle.
      const end = wings.points.length,
        center = p(w * 0.544, y + 0.057);
      for (let k = first; k < end; k += 3) {
        const dx = wings.points[k] - center[0],
          dy = wings.points[k + 1] - center[1];
        wings.points[k] = center[0] + dx * co + dy * s;
        wings.points[k + 1] = center[1] - dx * s + dy * co;
      }
    }
  }
  wings.dot(0, 0, 0.05, 0.148, straw);
  wings.dot(0, 0, 0.142, 0.077, scarlet);
  wings.mesh(axle);
  return (t) => {
    axle.rotation.z = 0.51 - t * 0.62 + 0.06 * sin(t * 1.43);
  };
}
function puffs(parent, x, y, z, fire) {
  const live = [];
  for (let i = 0; i < 5; i++) {
    const h = ball(parent, flat(fire ? 0xc68a86 : 0xd9f4ff, 0.33), 1, 0, 0, 0, 7);
    h.castShadow = false;
    live.push(h);
  }
  return (t) => {
    for (let i = 0; i < live.length; i++) {
      const u = (t * 0.41 + i * 0.2) % 1,
        p = live[i];
      p.position.set(x - u * u * 0.52 + sin(t * 3 + i) * 0.04, y + u * 1.51, z + cos(2 * t + i) * 0.061);
      p.scale.setScalar(0.074 + 0.153 * u);
      p.material.opacity = 0.42 * sin(PI * u);
    }
  };
}
function roof(c, x, y, z, w, h, d, m, snow) {
  for (const side of [-1, 1]) {
    const n = 7;
    for (let j = 0; j < n; j++) {
      const v = j / n;
      c.block(
        x + side * w * v,
        y + h * (1 - v),
        z,
        (w / n) * 1.28,
        (h / n) * 1.41,
        d,
        j % 2 ? m : tint(m, 0.82),
        0,
        0.024,
      );
      if (snow)
        c.block(
          x + side * w * v,
          y + h * (1 - v) + 0.077,
          z,
          (w / n) * 1.52,
          (h / n) * 1.22,
          d + 0.05,
          white,
          0,
          0.059,
        );
    }
    c.beam([x, y + h, z + d / 2 + 0.033], [x + side * w, y, z + d / 2 + 0.033], 0.066, 0.068, pine, bark, 5);
  }
  c.beam(
    [x, y + h + 0.064, z - d * 0.53],
    [x, y + h + 0.064, z + d * 0.52],
    0.087,
    0.087,
    snow ? white : straw,
  );
}
function lodge(base, moving, land, x, z, small = false) {
  const winter = land.t.id === 'ice',
    hot = land.t.id === 'forge';
  const size = small ? 0.72 : 1.04,
    angle = small ? -0.25 : 0.28;
  const site = plot(base, land, x, z, size, angle);
  const c = new Clay();
  footing(c, land.t.stone[0], winter ? white : land.t.base);
  const m = hot ? coal : pine;
  for (let j = 0; j < 5; j++)
    c.block(
      0,
      0.134 + j * 0.131,
      0,
      j % 2 ? 1.08 : 1.23,
      0.145,
      j % 2 ? 1.017 : 0.87,
      j % 2 ? m : tint(m, 1.32),
      0,
      0.044,
    );
  for (let j = 0; j < 7; j++)
    c.block(0, 0.714 + 0.1 * j, 0, 1.036 - 0.139 * j, 0.106, 0.882, hot ? iron : pearl);
  for (const s of [-1, 1]) {
    c.block(s * 0.507, 0.397, 0.419, 0.09, 0.741, 0.165, bark);
    door(c, s * 0.354, 0.487, 0.483, 0.166, 0.208, sun, true);
  }
  door(c, 0, 0.347, 0.46, 0.327, 0.529, hot ? 0xef4823 : mint);
  door(c, 0, 0.889, 0.421, 0.281, 0.238, sun, true);
  roof(c, 0, 0.679, 0, 0.77, 0.83, 1.29, hot ? scarlet : land.t.roof, winter);
  c.block(-0.389, 1.25, -0.17, 0.23, 0.803, 0.242, 0xc35642);
  c.block(-0.389, 1.65, -0.17, 0.34, 0.15, 0.341, bark);
  c.block(-0.389, 1.74, -0.17, 0.36, 0.069, 0.364, winter ? white : straw);
  c.block(-0.389, 1.776, -0.17, 0.212, 0.048, 0.212, coal);
  if (winter)
    for (let i = 0; i < 11; i++)
      c.dot((i - 5) * 0.136, 0.817 + 0.143 * (5 - abs(i - 5)), 0.67, 0.074, white, 1.45, 0.89);
  c.mesh(site);
  if (small) return;
  return puffs(moving, x - 0.42 * size, site.position.y + 1.79 * size, z - 0.05, false);
}
function smithy(base, moving, land, x, z) {
  const c = new Clay(),
    site = plot(base, land, x, z, 1.025, 0.18);
  footing(c, coal, iron);
  c.turn(
    0,
    0,
    [
      [0.02, 0.64, coal],
      [0.23, 0.65, iron],
      [0.79, 0.57, coal],
      [1.16, 0.316, iron],
      [1.69, 0.303, coal],
      [1.8, 0.351, iron],
      [1.86, 0.271, 0xff3814],
    ],
    10,
  );
  for (const [u, r] of [
    [0.252, 0.654],
    [0.79, 0.596],
    [1.13, 0.398],
    [1.59, 0.334],
  ]) {
    c.turn(
      0,
      0,
      [
        [u, r, 0x972d19],
        [u + 0.034, r, straw],
        [u + 0.074, r, pine],
      ],
      10,
    );
    for (let i = 0; i < 10; i++)
      c.dot(sin((i * TAU) / 10) * r, u + 0.022, cos((i * TAU) / 10) * r, 0.04, sun, 1, 1, 5);
  }
  c.block(0, 0.5, 0.534, 0.67, 0.59, 0.19, bark);
  c.block(0, 0.492, 0.598, 0.545, 0.493, 0.122, 0xff4313);
  c.block(0, 0.424, 0.668, 0.411, 0.28, 0.058, 0xffbc2f);
  for (let i = -2; i <= 2; i++) c.block(i * 0.115, 0.508, 0.711, 0.044, 0.476, 0.068, coal);
  c.block(0, 0.244, 0.69, 0.79, 0.142, 0.416, iron);
  c.mesh(site);
  const flame = group(moving, x - 0.055, site.position.y + 1.725, z + 0.037);
  const embers = new Clay();
  for (let i = 0; i < 6; i++)
    embers.turn(
      sin((i * TAU) / 6) * 0.149,
      cos((i * TAU) / 6) * 0.149,
      [
        [0, 0.127, 0xff2200],
        [0.23, 0.115, 0xff870f],
        [0.375 + (i % 3) * 0.174, 0.018, 0xffff74, -0.02, 0, 0.118],
      ],
      5,
    );
  const fire = embers.mesh(flame, {
    material: new T.MeshBasicMaterial({ vertexColors: true }),
    cast: false,
    receive: false,
  });
  const smoke = puffs(moving, x, site.position.y + 1.97, z, true);
  return (t) => {
    smoke(t);
    fire.scale.y = 0.74 + 0.25 * sin(5 * t) + 0.124 * cos(11 * t);
    fire.rotation.y = t * 1.54;
  };
}
function bridge(parent, land) {
  const stone = land.t.id === 'forge',
    winter = land.t.id === 'ice',
    z = stone ? 2.36 : -0.5,
    x = land.river(z);
  const c = new Clay(),
    length = land.wide(z) + 0.482,
    planks = 13,
    s = (length * 2) / (planks - 1);
  const arch = (u) => -0.39 + 0.34 * (1 - u * u) + 0.244 * u;
  const board = stone ? 0x7d6488 : winter ? 0x977164 : 0xc57132;
  for (let i = 0; i < planks; i++) {
    const u = i / 6 - 1,
      h = arch(u);
    c.block(
      x + length * u,
      h,
      z,
      s * 0.967,
      0.123,
      0.739 + (i % 3) * 0.035,
      i % 2 ? board : tint(board, 0.83),
      0,
      0.026,
    );
    for (const side of [-1, 1]) {
      c.dot(x + length * u, h + 0.063, z + 0.281 * side, 0.026, stone ? sun : bark, 0.58, 1, 6);
      if (i % 3 === 0) {
        c.block(x + length * u, h, z + 0.39 * side, 0.104, 1.11, 0.102, stone ? iron : pine);
        c.block(x + length * u, h + 0.464, z + 0.39 * side, 0.133, 0.066, 0.131, straw);
        c.dot(x + length * u, h + 0.545, z + 0.39 * side, 0.081, winter ? white : stone ? 0xff8041 : sun);
        if (i !== 0) {
          const v = u - 0.5;
          for (const lift of [-0.066, 0.37])
            c.beam(
              [x + length * v, arch(v) + lift, z + 0.39 * side],
              [x + length * u, h + lift, z + 0.39 * side],
              0.034,
              0.034,
              stone ? coal : lift > 0 ? straw : pine,
            );
        }
      }
    }
  }
  c.mesh(parent);
}
function fence(parent, land, x, z, dx, dz, n) {
  const c = new Clay();
  let prev;
  for (let i = 0; i < n; i++) {
    const px = x + i * dx,
      pz = z + i * dz,
      y = land.height(px, pz);
    c.block(px, y + 0.112, pz, 0.106, 0.464, 0.11, pine, 0.12);
    c.dot(px, y + 0.344, pz, 0.065, land.t.id === 'ice' ? white : straw, 0.6);
    if (prev)
      for (const lift of [0.09, 0.237])
        c.beam(
          [prev[0], prev[1] + lift, prev[2]],
          [px, y + lift, pz],
          0.052,
          0.052,
          0xf5b759,
          0xc87532,
          4,
          0.72,
        );
    prev = [px, y, pz];
  }
  c.mesh(parent);
}
export function village(base, moving, land) {
  const t = land.t.id;
  const winter = t === 'ice',
    hot = t === 'forge';
  const x = -5.74,
    z = winter ? -1.53 : 1.923;
  const maker = winter ? lodge : hot ? smithy : windmill;
  const update = maker(base, moving, land, x, z);
  fence(base, land, -6.59, z + 1, 0.413, 0.094, 5);
  bridge(base, land);
  // The far hamlet is visible when the camera backs out on phones.
  const far = maker(base, moving, land, -1.49, -6.235);
  lodge(base, moving, land, 0.91, -6.58, true);
  fence(base, land, -1.65, -5.17, 0.49, -0.048, 8);
  return (t) => {
    update(t);
    far(t);
  };
}

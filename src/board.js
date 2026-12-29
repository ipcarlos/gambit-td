import * as T from 'three';
import {
  group,
  batch,
  box,
  cyl,
  mesh,
  ball,
  texture,
  solid,
  flat,
  seedRandom,
  gold,
  bronze,
  PI,
} from './models.js';
import { key, inside, SIZE } from './game.js';

function stone(c, s, rand, kind) {
  const road = kind === 2;
  const [base, dark, bright] = [
    ['#e7d6a5', '#b29264', '#fff1b1'],
    ['#377760', '#1b4034', '#9ccd81'],
    ['#ad6d36', '#57270d', '#ebac61'],
  ][kind];
  c.fillStyle = base;
  c.fillRect(0, 0, s, s);
  if (road) {
    // Interlocking courses of irregular, worn, warm flagstones.
    for (let i = 0; i < 3; i++) {
      const rowHeight = s / 3,
        y = i * rowHeight;
      let x = 0;
      const widths = i === 1 ? [0.26, 0.49, 0.25] : [0.42 + rand() * 0.16];
      if (widths.length === 1) widths.push(1 - widths[0]);
      for (const ratio of widths) {
        const right = x + ratio * s,
          pad = 1.6;
        c.beginPath();
        c.moveTo(x + pad, y + 4 + rand() * 9);
        c.lineTo(x + rand() * 14 + 5, y + pad);
        c.lineTo(right - 5 - rand() * 12, y + pad);
        c.lineTo(right - pad, y + rand() * 9 + 6);
        c.lineTo(right - pad, y + rowHeight - 5 - rand() * 14);
        c.lineTo(right - rand() * 11 - 5, y + rowHeight - pad);
        c.lineTo(x + rand() * 15 + 6, y + rowHeight - pad);
        c.lineTo(x + pad, y + rowHeight - 6 - rand() * 12);
        c.closePath();
        c.fillStyle = ['#d39450', '#d89b53', '#cd8d4b', '#dea55f', '#dea35f'][Math.floor(rand() * 5)];
        c.fill();
        c.save();
        c.clip();
        c.lineWidth = 9;
        c.strokeStyle = '#ffdc8d66';
        c.stroke();
        c.restore();
        x = right;
      }
    }
  } else {
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      let x = rand() * s,
        y = rand() * s;
      c.moveTo(x, y);
      const dir = rand() - 0.5;
      for (let j = 0; j < 20; j++) {
        x += rand() * 14 - 13;
        y += rand() * 14 - 6 + dir * 11;
        c.lineTo(x, y);
      }
      c.lineWidth = 1 + rand() * 2;
      c.strokeStyle = rand() < 0.5 ? bright + '31' : dark + '30';
      c.stroke();
    }
  }
  for (const size of [64, 22, 10, 3]) {
    const n = ((s * s) / (size * size)) * 1.25;
    c.globalAlpha = size > 12 ? 0.036 : 0.07;
    for (let i = 0; i < n; i++) {
      c.fillStyle = rand() < 0.5 ? dark : bright;
      c.beginPath();
      c.ellipse(rand() * s, rand() * s, rand() * size * 1.5, rand() * size, -0.65, 0, PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  if (!road) {
    const g = c.createLinearGradient(0, 0, s * 0.44, s);
    g.addColorStop(0, '#ffffe434');
    g.addColorStop(0.4, '#ffffff00');
    g.addColorStop(1, '#36241638');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    c.strokeStyle = dark + '80';
    c.lineWidth = 4;
    c.strokeRect(4, 4, s - 8, s - 8);
    c.strokeStyle = bright + '55';
    c.lineWidth = 2;
    c.strokeRect(7, 7, s - 14, s - 14);
    for (let i = 0; i < 4; i++) {
      c.translate(s, 0);
      c.rotate(PI / 2);
      c.beginPath();
      c.moveTo(11, 28);
      c.lineTo(11, 11);
      c.lineTo(28, 11);
      c.closePath();
      c.fillStyle = dark + '6b';
      c.fill();
    }
  }
}
function terrain() {
  const rand = seedRandom(145);
  const atlas = texture(1024, (c, s) => {
    const step = s / 4;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        c.save();
        c.translate(x * step, y * step);
        c.beginPath();
        c.rect(0, 0, step, step);
        c.clip();
        stone(c, step, rand, Math.min(y, 2));
        c.restore();
      }
  });
  return new T.MeshStandardMaterial({ map: atlas, roughness: 0.88 });
}
function wood() {
  const rand = seedRandom(922);
  const color = texture(
    1024,
    (c, w, h) => {
      c.fillStyle = '#66321b';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 95; i++) {
        const y = rand() * h;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(
          rand() * w,
          y + rand() * 22 - 11,
          rand() * w,
          y + rand() * 24 - 12,
          w,
          y + 4 * rand(),
        );
        c.lineWidth = rand() * 4;
        c.strokeStyle = rand() < 0.5 ? '#df985b33' : '#25121433';
        c.stroke();
      }
    },
    128,
  );
  return new T.MeshStandardMaterial({ map: color, roughness: 0.73 });
}

function vines(parent, x, z, side, rand) {
  const p = group(parent, x, 0.06, z);
  const colors = [solid(0x2e6233), solid(0x508431), solid(0x9eae36)];
  for (let i = 0; i < 42; i++) {
    const t = rand(),
      r = (rand() - 0.45) * 0.34,
      a = PI * 0.5 * (i % 2);
    const leaf = ball(
      p,
      colors[Math.floor(rand() * 3)],
      0.046 + t * 0.03,
      side[0] * (r + Math.cos(a) * t * 0.38),
      0.036 + Math.sin(t * 7) * 0.053,
      side[1] * (r + Math.sin(a) * t * 0.43),
      6,
    );
    leaf.scale.set(0.74, 0.367, 1.56);
    leaf.rotation.set(rand() - 0.35, rand() * 5, rand() * 0.72);
  }
  const blossom = solid(0xffcc5c, 0.1, 0.6, 0x552203);
  for (let i = 0; i < 9; i++)
    ball(p, blossom, rand() * 0.029 + 0.021, side[0] * rand() * 0.16, 0.122, side[1] * rand() * 0.37, 6);
}
export function makeBoard(parent, game) {
  const board = group(parent),
    p = group(board),
    rand = seedRandom(509),
    tiles = terrain(),
    oak = wood();
  const base = solid(0x31190e),
    joint = solid(0x53341f),
    brass = solid(0xd38c36, 0.4, 0.45),
    dark = solid(0x63321c);
  box(p, base, 8.64, 0.33, 8.64, 0, -0.334, 0, 0.098);
  box(p, brass, 8.66, 0.044, 8.66, 0, -0.38, 0, 0.019);
  box(p, oak, 8.67, 0.184, 8.67, 0, -0.26, 0, 0.044);
  box(p, brass, 8.71, 0.075, 8.71, 0, -0.175, 0, 0.032);
  box(p, dark, 8.7, 0.127, 8.7, 0, -0.115, 0, 0.048);
  box(p, joint, 8.07, 0.1, 8.07, 0, -0.132, 0);
  for (let edge = 0; edge < 4; edge++) {
    const rim = group(p);
    rim.rotation.y = (edge * PI) / 2;
    box(rim, oak, 8.61, 0.12, 0.343, 0, -0.024, 4.173, 0.029);
    for (const z of [4.026, 4.301]) box(rim, brass, 8.53, 0.036, 0.03, 0, 0.033, z, 0.011);
    for (const z of [4.065, 4.265]) box(rim, bronze, 8.53, 0.012, 0.014, 0, 0.034, z);
    for (let i = 0; i <= 6; i++) {
      box(rim, brass, 0.036, 0.014, 0.036, i - 3, 0.039, 4.167).rotation.y = PI / 4;
    }
    const corner = group(rim, 4.172, 0, 4.172);
    box(corner, brass, 0.413, 0.48, 0.413, 0, -0.189, 0, 0.057);
    box(corner, bronze, 0.354, 0.046, 0.354, 0, 0.066, 0, 0.024);
    box(corner, gold, 0.225, 0.033, 0.225, 0, 0.094, 0, 0.027).rotation.y = PI / 4;
    const jewel = mesh(
      corner,
      new T.OctahedronGeometry(0.119),
      solid(0x119879, 0.42, 0.3, 0x003a20),
      0,
      0.121,
      0,
    );
    jewel.scale.y = 0.74;
    for (const u of [-1, 1]) {
      box(corner, brass, 0.346, 0.24, 0.335, -0.263, 0.007 * u - 0.133, 0, 0.018).scale.y = 0.93;
      cyl(corner, gold, 0.043, 0.049, 0.023, -0.271, 0.056, 0.084 * u, 8);
    }
    box(rim, brass, 0.66, 0.286, 0.125, 0, -0.205, 4.315, 0.026);
    box(rim, bronze, 0.514, 0.215, 0.035, 0, -0.205, 4.387, 0.018);
    box(rim, gold, 0.137, 0.137, 0.038, 0, -0.205, 4.409, 0.014).rotation.z = PI / 4;
  }
  const lettering = texture(
    1024,
    (c, w, h) => {
      c.font = 'bold 31px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffd992';
      for (let i = 0; i < 8; i++) {
        c.fillText('ABCDEFGH'[i], ((i + 0.5) * w) / 8, 26);
        c.fillText(8 - i, ((i + 0.5) * w) / 8, 80);
      }
    },
    104,
  );
  const textM = flat(0xffffff, 1, { map: lettering, alphaTest: 0.3 });
  for (let k = 0; k < 16; k++) {
    const label = mesh(
      p,
      new T.PlaneGeometry(0.72, 0.329),
      textM,
      k < 8 ? k - 3.5 : k === 8 + game.path[0].y ? 4.165 : -4.165,
      0.047,
      k < 8 ? 4.167 : k - 11.5,
    );
    label.rotation.x = -PI / 2;
    const uv = label.geometry.attributes.uv;
    for (let v = 0; v < uv.count; v++)
      uv.setXY(v, ((k % 8) + uv.getX(v)) / 8, ((k < 8 ? 1 : 0) + uv.getY(v)) / 2);
  }
  for (let x = 0; x < SIZE; x++)
    for (let y = 0; y < SIZE; y++) {
      const a = x - 3.5,
        b = y - 3.5,
        onRoad = game.road.has(key(x, y)),
        index = onRoad ? (rand() > 0.5 ? 2 : 3) : (x + y) % 2;
      const j = Math.floor(rand() * 4);
      const tile = box(
        p,
        tiles,
        onRoad ? 1 : 0.991,
        0.128,
        onRoad ? 1 : 0.991,
        a,
        onRoad ? -0.086 : -0.064,
        b,
        onRoad ? 0 : 0.023,
      );
      const uv = tile.geometry.attributes.uv;
      for (let v = 0; v < uv.count; v++)
        uv.setXY(v, (j + 0.006 + uv.getX(v) * 0.988) / 4, (3 - index + 0.006 + uv.getY(v) * 0.988) / 4);
      if (!onRoad) continue;
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        if (inside(x + dx, y + dy) && !game.road.has(key(x + dx, y + dy))) {
          box(p, bronze, dx ? 0.058 : 1, 0.059, dx ? 1 : 0.058, a + dx * 0.47, 0.003, b + dy * 0.47, 0.011);
          box(p, brass, dx ? 0.023 : 0.94, 0.016, dx ? 0.94 : 0.023, a + dx * 0.47, 0.034, b + dy * 0.47);
          for (let l = 0; l < 8; l++) {
            const u = rand() - 0.5;
            const pebble = ball(
              p,
              l % 2 ? bronze : brass,
              0.023 + rand() * 0.022,
              a + dx * (0.4 + rand() * 0.04) + dy * u,
              -0.011,
              b + dy * (0.4 + rand() * 0.04) + dx * u,
              6,
            );
            pebble.scale.y = 0.51;
          }
        }
      }
    }
  vines(p, -4.228, -4.18, [1, 1], rand);
  vines(p, 4.241, -4.187, [-1, 1], rand);
  vines(p, -4.24, 4.244, [1, -1], rand);
  vines(p, 4.23, 4.21, [-1, -1], rand);
  batch(p);
  return board;
}

export function markers(parent, path) {
  const chevrons = [];
  const tex = texture(128, (c) => {
    c.beginPath();
    c.moveTo(30, 18);
    c.lineTo(59, 18);
    c.lineTo(103, 64);
    c.lineTo(59, 110);
    c.lineTo(30, 110);
    c.lineTo(72, 64);
    c.closePath();
    c.shadowColor = '#9b4101';
    c.shadowBlur = 15;
    c.shadowOffsetY = 3;
    c.lineWidth = 7;
    c.lineJoin = 'round';
    c.strokeStyle = '#c37a14';
    c.stroke();
    c.fillStyle = '#fff7ac';
    c.fill();
  });
  for (let i = 0; i < path.length; i++) {
    const a = path[i],
      b = path[i + 1] || { x: a.x + 1, y: a.y },
      c = path[i - 1] || { x: a.x - 1, y: a.y };
    if (a.x - c.x !== b.x - a.x || a.y - c.y !== b.y - a.y) continue;
    const m = flat(0xffffff, 0.8, { map: tex });
    const arrow = mesh(parent, new T.PlaneGeometry(0.51, 0.51), m, a.x - 3.5, 0.008, a.y - 3.5);
    arrow.rotation.order = 'YXZ';
    arrow.rotation.x = -PI / 2;
    arrow.rotation.y = Math.atan2(a.y - b.y, b.x - a.x);
    chevrons.push({ arrow, i });
  }
  return chevrons;
}

import * as T from 'three';
import { seedRandom, texture, PI } from '../models.js';

function color(c) {
  return '#' + new T.Color(c).getHexString();
}
function mix(a, b, t) {
  const x = new T.Color(a).convertLinearToSRGB().lerp(new T.Color(b).convertLinearToSRGB(), t);
  return '#' + x.convertSRGBToLinear().getHexString();
}
function poly(c, points, mat) {
  c.fillStyle = mat;
  c.beginPath();
  c.moveTo(...points[0]);
  for (const pt of points.slice(1)) c.lineTo(...pt);
  c.closePath();
  c.fill();
}
function chip(c, rand, x, y, s, col) {
  c.save();
  c.translate(x, y);
  c.rotate(rand() * 1.7);
  poly(
    c,
    [
      [-s, 0],
      [-s * 0.3, -s * 0.5],
      [s * 0.89, -s * 0.34],
      [s, 0.1 * s],
      [s * 0.3, 0.47 * s],
      [-s * 0.42, s * 0.52],
    ],
    col,
  );
  c.restore();
}
// The road is lower than the chessboard. Its larger paving stones contrast
// with small flecks cut into the jade, blue ice or amethyst playing surface.
function paving(c, s, t, rand) {
  const forge = t.id === 'forge',
    ice = t.id === 'ice';
  const grout = forge ? '#753535' : ice ? '#99452b' : '#9f4e1f';
  const base = mix(t.road, grout, forge ? 0.22 : 0.18);
  c.fillStyle = mix(base, grout, 0.62);
  c.fillRect(0, 0, s, s);
  const row = s / 3;
  for (let j = 0; j < 3; j++) {
    const h = row,
      side = rand() * 0.12;
    const spans = j === 1 ? [0.21 + side, 0.54 - side, 0.25] : [0.45 + side, 0.55 - side];
    let x = 0;
    for (const span of spans) {
      const y = j * h,
        w = s * span,
        p = 1.3;
      const a = 3 + rand() * 12,
        b = 5 + rand() * 9;
      const shape = [
        [x + p, y + a],
        [x + a, y + p],
        [x + w - b, y + p],
        [x + w - p, y + b],
        [x + w - p, y + h - a],
        [x + w - a, y + h - p],
        [x + b, y + h - p],
        [x + p, y + h - b],
      ];
      poly(c, shape, mix(base, grout, 0.42));
      const stone = mix(base, '#ffec93', rand() * 0.17);
      poly(
        c,
        shape.map(([u, v]) => [u, Math.min(v, y + h - 5)]),
        stone,
      );
      poly(
        c,
        [
          shape[0],
          shape[1],
          shape[2],
          shape[3],
          [x + w - b - 4, y + 5],
          [x + a + 3, y + 5],
          [x + 5, y + a + 4],
        ],
        '#ffebb354',
      );
      for (let q = 0; q < 7; q++)
        chip(
          c,
          rand,
          x + w * 0.12 + rand() * w * 0.73,
          y + 8 + rand() * (h - 17),
          1 + rand() * 4,
          q % 2 ? '#ffde8122' : '#84432118',
        );
      x += w;
    }
  }
}
function tile(c, s, t, kind, rand) {
  if (kind === 2) {
    paving(c, s, t, rand);
    return;
  }
  const base = t.tile[kind];
  const cold = t.id === 'ice',
    hot = t.id === 'forge';
  const low = kind
    ? cold
      ? '#194886'
      : hot
        ? '#55256b'
        : '#1a7950'
    : cold
      ? '#a0c9dc'
      : hot
        ? '#b06431'
        : '#c58536';
  const shine = kind ? (cold ? '#b5fbff' : hot ? '#eb8dff' : '#c1f759') : '#fffde8';
  const g = c.createLinearGradient(0, 0, s * 0.47, s);
  const tint = rand() * 0.04;
  g.addColorStop(0, mix(base, shine, 0.28 + tint));
  g.addColorStop(0.52, mix(base, low, 0.11 + tint));
  g.addColorStop(1, mix(base, low, 0.28 + tint));
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 64; i++) {
    const x = rand() * s,
      y = rand() * s,
      r = 2 + rand() * 25;
    chip(c, rand, x, y, r, i % 2 ? low + '09' : shine + '19');
  }
  if (kind && cold) {
    for (let i = 0; i < 3; i++) {
      const u = (rand() * s) / 1.5;
      poly(
        c,
        [
          [u, 0],
          [u + 11 + rand() * 12, 0],
          [u - 118, s],
          [u - 123, s],
        ],
        '#c4fcff21',
      );
    }
  }
  if (kind && hot) {
    for (let i = 0; i < 4; i++) {
      const x = rand() * s,
        y = rand() * s,
        r = 12 + rand() * 57;
      poly(
        c,
        [
          [x, y],
          [x - r * 0.5, y + r * 0.24],
          [x - r * 0.2, y - r * 0.73],
        ],
        i % 2 ? '#f286ff13' : '#3e175812',
      );
    }
  }
  if (kind && !hot && !cold) {
    for (let i = 0; i < 5; i++) {
      const x = 20 + rand() * (s - 40),
        y = 23 + rand() * (s - 46),
        h = 8 + rand() * 11;
      poly(
        c,
        [
          [x - h, y - h * 0.41],
          [x, y],
          [x + h * 0.49, y - h],
          [x + h * 0.21, y + h * 0.21],
          [x - h * 0.21, y + h * 0.21],
        ],
        i % 2 ? '#e4ff7544' : '#1c853438',
      );
    }
  }
  // Inset bevel and small chips. These stay clear of the piece base.
  c.strokeStyle = low + 'b0';
  c.lineWidth = 7;
  c.strokeRect(3, 3, s - 6, s - 6);
  c.strokeStyle = shine + '99';
  c.lineWidth = 4;
  c.strokeRect(8, 8, s - 16, s - 16);
  poly(
    c,
    [
      [0, 0],
      [s, 0],
      [s - 15, 13],
      [15, 13],
      [15, s - 14],
      [0, s],
    ],
    '#fffacd48',
  );
  poly(
    c,
    [
      [s, 0],
      [s, s],
      [0, s],
      [16, s - 13],
      [s - 13, s - 13],
      [s - 13, 15],
    ],
    low + '6e',
  );
  for (let i = 0; i < 4; i++) {
    const amount = 4 + rand() * 11;
    poly(
      c,
      [
        [11, 11],
        [11 + amount * 1.27, 11],
        [11, 11 + amount],
      ],
      low + '91',
    );
    c.translate(s, 0);
    c.rotate(PI * 0.5);
  }
}
export function terrain(t) {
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
        tile(c, step, t, Math.min(y, 2), rand);
        c.restore();
      }
  });
  return new T.MeshStandardMaterial({ map: atlas, roughness: 0.83 });
}
export function wood(t) {
  const rand = seedRandom(922);
  const map = texture(
    1024,
    (c, w, h) => {
      c.fillStyle = color(t.wood);
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        const y = rand() * h;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(
          rand() * w,
          y + rand() * 23 - 11,
          rand() * w,
          y + rand() * 25 - 12,
          w,
          y + 4 * rand(),
        );
        c.lineWidth = rand() * 4;
        c.strokeStyle = rand() < 0.5 ? '#ffb27442' : '#2f123140';
        c.stroke();
      }
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffdb725e');
      g.addColorStop(0.3, '#531f1f00');
      g.addColorStop(1, '#290d216f');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    128,
  );
  return new T.MeshStandardMaterial({ map, roughness: 0.73 });
}

export function paintLabels(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.font = '400 32px Contador,Cartel,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 5;
  c.strokeStyle = '#4d202e';
  c.lineJoin = 'round';
  c.fillStyle = '#ffefb0';
  for (let i = 0; i < 8; i++) {
    const x = ((i + 0.5) * w) / 8;
    for (const [text, y] of [
      ['ABCDEFGH'[i], 26],
      [8 - i, 78],
    ]) {
      c.strokeText(text, x, y + 1);
      c.fillText(text, x, y + 1);
    }
  }
}

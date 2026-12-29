import * as T from 'three';
import { TAU } from '../models.js';

const palette = new Map();
export function rgb(hex) {
  if (typeof hex !== 'number') return hex;
  let c = palette.get(hex);
  if (!c) {
    const col = new T.Color(hex);
    c = [col.r, col.g, col.b];
    palette.set(hex, c);
  }
  return c;
}
export function tint(hex, value) {
  const c = rgb(hex);
  return [c[0] * value, c[1] * value, c[2] * value];
}
export function blend(a, b, t) {
  const u = rgb(a),
    v = rgb(b),
    f = 1 - t;
  return [u[0] * f + v[0] * t, u[1] * f + v[1] * t, u[2] * f + v[2] * t];
}
export const clamp = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
export function ease(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function choose(rand, list) {
  return list[Math.floor(rand() * list.length)];
}
const a1 = new T.Vector3(),
  a2 = new T.Vector3(),
  a3 = new T.Vector3();

// A whole collection of trees, cliffs and houses can share one indexed mesh.
// Palette gradients run up the forms; the normals keep the bevels under the sun.
export class Clay {
  constructor() {
    this.points = [];
    this.index = [];
    this.colors = [];
    this.flex = [];
  }
  v(x, y, z, col, bend = 0) {
    const c = rgb(col);
    this.colors.push(c[0], c[1], c[2]);
    this.flex.push(bend);
    return this.points.push(x, y, z) / 3 - 1;
  }
  quad(a, b, c, d) {
    this.index.push(a, b, d, b, c, d);
  }
  tri(a, b, c) {
    this.index.push(a, b, c);
  }
  join(k, base, n) {
    for (let i = 0; i < n; i++) this.quad(k + i, k + ((i + 1) % n), base + ((i + 1) % n), base + i);
  }
  lid(k, n, up) {
    for (let j = 1; j < n - 1; j++) {
      if (up) this.tri(k, k + j, k + j + 1);
      else this.tri(k, k + j + 1, k + j);
    }
  }
  // A lathed profile specified as [y,radius,color,shiftX,shiftZ,sway].
  turn(x, z, rings, n = 9, theta = 0, squash = 1, distort = null, caps = true) {
    const first = this.points.length / 3,
      a = TAU / n;
    for (let j = 0; j < rings.length; j++) {
      const [y, r, c, dx = 0, dz = 0, w = 0] = rings[j],
        k = this.points.length / 3;
      for (let i = 0; i < n; i++) {
        const angle = i * a + theta;
        const d = distort ? distort(i, j, angle) : null;
        const rad = d ? r * d[0] : r;
        this.v(
          x + dx + Math.sin(angle) * rad,
          y + (d ? d[1] : 0),
          z + dz + Math.cos(angle) * rad * squash,
          d && d[2] ? tint(c, d[2]) : c,
          w,
        );
      }
      if (j) this.join(k - n, k, n);
    }
    if (caps) {
      this.lid(first, n, false);
      this.lid(this.points.length / 3 - n, n, true);
    }
  }
  dot(x, y, z, r, color, sy = 1, sz = 1, n = 7, bend = 0) {
    this.turn(
      x,
      z,
      [
        [y - r * sy * 0.9, 0.44 * r, tint(color, 0.59), 0, 0, bend],
        [y - sy * r * 0.19, r, color, 0, 0, bend],
        [y + sy * r * 0.52, r * 0.86, tint(color, 1.04), 0, 0, bend],
        [y + sy * r * 0.92, r * 0.38, tint(color, 1.15), 0, 0, bend],
      ],
      n,
      x - z,
      sz,
    );
  }
  beam(p, q, r1, r2, c1, c2 = c1, n = 6, twist = 0) {
    const k = this.points.length / 3;
    a1.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    if (Math.abs(a1.y) > 0.98) a2.set(1, 0, 0);
    else a2.set(0, 1, 0);
    a3.crossVectors(a2, a1).normalize();
    a2.crossVectors(a1, a3).normalize();
    for (let j = 0; j < 2; j++) {
      const u = j ? q : p,
        r = j ? r2 : r1;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n + twist,
          s = r * Math.sin(a),
          t = r * Math.cos(a);
        this.v(
          u[0] + s * a2.x + t * a3.x,
          u[1] + s * a2.y + t * a3.y,
          u[2] + s * a2.z + t * a3.z,
          j ? c2 : c1,
        );
      }
    }
    this.join(k, k + n, n);
    this.lid(k, n, false);
    this.lid(k + n, n, true);
  }
  block(x, y, z, w, h, d, c, rot = 0, bevel = 0.015) {
    const k = this.points.length / 3,
      s = Math.sin(rot),
      co = Math.cos(rot);
    const b = Math.min(w * 0.22, d * 0.22, h * 0.37, bevel);
    const rim = (scale, high, t) => {
      const l = 0.5 * w - scale,
        r = 0.5 * d - scale,
        e = Math.max(b * 0.2, b - scale);
      for (const [a, f] of [
        [-l + e, r],
        [l - e, r],
        [l, r - e],
        [l, -r + e],
        [l - e, -r],
        [-l + e, -r],
        [-l, -r + e],
        [-l, r - e],
      ])
        this.v(x + a * co + f * s, high, z + f * co - a * s, t);
    };
    rim(0, y - h * 0.5, tint(c, 0.73));
    rim(0, y + h * 0.5 - b, c);
    rim(0.76 * b, y + h * 0.5, tint(c, 1.12));
    this.join(k, k + 8, 8);
    this.join(k + 8, k + 16, 8);
    this.lid(k, 8, false);
    this.lid(k + 16, 8, true);
  }
  mesh(parent, { sway = null, double = false, cast = true, receive = true, material = null } = {}) {
    if (!this.index.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const m =
      material ||
      new T.MeshLambertMaterial({ vertexColors: true, side: double ? T.DoubleSide : T.FrontSide });
    if (sway) {
      g.setAttribute('bend', new T.Float32BufferAttribute(this.flex, 1));
      m.onBeforeCompile = (shader) => {
        shader.uniforms.windTime = sway;
        shader.vertexShader =
          'uniform float windTime; attribute float bend;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
          float gust=sin(position.z*1.6+windTime*1.87+position.x*.76);
          transformed.x+=bend*(.3+gust*.43+sin(windTime*2.9+position.y*1.62)*.24);
          transformed.z+=bend*gust*.31;`,
          );
      };
      m.customProgramCacheKey = () => 'miniature_wind';
    }
    const o = new T.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = receive;
    parent.add(o);
    return o;
  }
}

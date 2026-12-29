import * as T from 'three';
import { TAU } from './models.js';

// All moving trails share a small dynamic buffer. A path is sampled in world
// coordinates so a dart can pass behind another miniature or above its head.
const add = (array, length, size) => {
  const field = new T.BufferAttribute(new Float32Array(length * size), size);
  field.setUsage(T.DynamicDrawUsage);
  array.push(field);
  return field;
};
const axis = new T.Vector3(),
  a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3();
const white = new T.Color(0xfffce9),
  sun = new T.Color(0xffdb53),
  lit = new T.Color(0xfff0a3);
const palette = {
  rook: new T.Color(0x1593ff),
  bishop: new T.Color(0x16e892),
  queen: new T.Color(0xffab0d),
  knight: new T.Color(0xbc44ff),
};
const height = { rook: 0, knight: 1.75, bishop: 0.37, queen: 0.52 };
const time = { rook: 0.171, bishop: 0.234, knight: 0.306, queen: 0.238 };
const slices = { rook: 3, bishop: 7, knight: 10, queen: 6 };

class Quads {
  constructor(scene, capacity, map = null, blend = T.NormalBlending) {
    this.capacity = capacity;
    const g = (this.geometry = new T.BufferGeometry()),
      indices = [];
    const uv = new Float32Array(capacity * 8);
    for (let i = 0; i < capacity; i++) {
      const k = 4 * i;
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
      uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    }
    g.setIndex(indices);
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    this.dynamic = [];
    this.position = add(this.dynamic, 4 * capacity, 3);
    this.tint = add(this.dynamic, 4 * capacity, 4);
    g.setAttribute('position', this.position);
    g.setAttribute('color', this.tint);
    const material = new T.MeshBasicMaterial({
      map,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: blend,
    });
    material.forceSinglePass = true;
    const obj = (this.obj = new T.Mesh(g, material));
    obj.frustumCulled = false;
    obj.visible = false;
    scene.add(obj);
    this.count = 0;
  }
  finish() {
    this.obj.visible = this.count > 0;
    if (this.count > 0) {
      this.geometry.setDrawRange(0, this.count * 6);
      for (const att of this.dynamic) {
        att.clearUpdateRanges();
        att.addUpdateRange(0, this.count * 4 * att.itemSize);
        att.needsUpdate = true;
      }
    }
    this.count = 0;
  }
  line(p, q, side, r1, r2, color, alpha) {
    if (this.count >= this.capacity || alpha <= 0.005) return;
    const n = this.count++ * 4;
    this.position.setXYZ(n, p.x - r1 * side.x, p.y - r1 * side.y, p.z - r1 * side.z);
    this.position.setXYZ(n + 1, q.x - r2 * side.x, q.y - r2 * side.y, q.z - r2 * side.z);
    this.position.setXYZ(n + 2, q.x + r2 * side.x, q.y + r2 * side.y, q.z + r2 * side.z);
    this.position.setXYZ(n + 3, p.x + r1 * side.x, p.y + r1 * side.y, p.z + r1 * side.z);
    for (let j = 0; j < 4; j++) this.tint.setXYZW(n + j, color.r, color.g, color.b, alpha);
  }
  square(x, y, z, right, up, r, color, alpha) {
    if (this.count >= this.capacity || alpha <= 0.005) return;
    const n = this.count++ * 4;
    for (let i = 0; i < 4; i++) {
      const rx = i === 1 || i === 2 ? r : -r,
        ry = i < 2 ? -r : r;
      this.position.setXYZ(
        n + i,
        x + rx * right.x + ry * up.x,
        y + rx * right.y + ry * up.y,
        z + rx * right.z + ry * up.z,
      );
      this.tint.setXYZW(n + i, color.r, color.g, color.b, alpha);
    }
  }
}
const east = new T.Vector3(1, 0, 0),
  north = new T.Vector3(0, 0, -1);
const dummy = new T.Object3D();
class Facets {
  constructor(scene, capacity) {
    const obj = (this.obj = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial(),
      capacity,
    ));
    obj.frustumCulled = false;
    obj.visible = false;
    obj.count = 0;
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.setColorAt(0, sun);
    obj.instanceColor.setUsage(T.DynamicDrawUsage);
    scene.add(obj);
    this.capacity = capacity;
  }
  draw(x, y, z, r, spin, color) {
    const obj = this.obj;
    if (obj.count >= this.capacity || r < 0.003) return;
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(r);
    dummy.rotation.set(spin * 0.63, spin, spin * 0.12);
    dummy.updateMatrix();
    obj.setColorAt(obj.count, color);
    obj.setMatrixAt(obj.count++, dummy.matrix);
  }
  finish() {
    const obj = this.obj;
    obj.visible = obj.count > 0;
    if (obj.visible)
      for (const data of [obj.instanceMatrix, obj.instanceColor]) {
        data.clearUpdateRanges();
        data.addUpdateRange(0, obj.count * data.itemSize);
        data.needsUpdate = true;
      }
  }
}
function sample(shot, f, out) {
  out.lerpVectors(shot.start, shot.end, f);
  out.y += height[shot.type] * 2 * f * (1 - f);
  return out;
}

export class Spells {
  constructor(scene, textures) {
    this.lines = new Quads(scene, 2400);
    this.flashes = new Quads(scene, 430, textures.glow, T.AdditiveBlending);
    this.shadows = new Quads(scene, 218, textures.shadow);
    this.rings = new Quads(scene, 120, textures.ring, T.AdditiveBlending);
    this.shards = new Facets(scene, 1050);
    this.view = new T.Vector3();
    this.right = new T.Vector3();
    this.up = new T.Vector3();
    this.shadows.obj.renderOrder = -3;
    this.rings.obj.renderOrder = -2;
    this.flashes.obj.renderOrder = 2;
    this.reset();
  }
  reset() {
    this.shots = [];
    this.bursts = [];
  }
  fire(start, end, type, critical) {
    this.shots.push({
      start,
      end,
      type,
      critical,
      age: 0,
      duration: time[type],
      color: critical ? sun : palette[type],
    });
  }
  scatter(origin, col, count, span, motion) {
    const color = new T.Color(col);
    const shards = [];
    for (let i = 0; i < count * motion; i++) {
      const angle = Math.random() * TAU,
        r = (0.08 + 0.96 * Math.random()) * span;
      shards.push([r * Math.cos(angle), Math.random() * 0.85 + 0.18, r * Math.sin(angle)]);
    }
    this.bursts.push({ origin, color, age: 0, shards, span });
  }
  begin(camera, dt) {
    this.shards.obj.count = 0;
    this.right.setFromMatrixColumn(camera.matrixWorld, 0);
    this.up.setFromMatrixColumn(camera.matrixWorld, 1);
    this.view.setFromMatrixColumn(camera.matrixWorld, 2);
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const burst = this.bursts[i];
      burst.age += dt;
      const u = burst.age / 0.46;
      if (u >= 1) {
        this.bursts.splice(i, 1);
        continue;
      }
      const { origin: p, color, shards, span } = burst;
      const power = span < 0.42 ? 0.31 : 0.72;
      this.flare(p.x, p.y, p.z, power, color, (1 - u) ** 4 * 0.76);
      for (const [x, y, z] of shards) {
        this.shards.draw(
          p.x + x * u,
          p.y + y * u - 0.76 * u * u,
          p.z + z * u,
          0.056 * (1 - u),
          2 + x + u * 5,
          color,
        );
      }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i];
      // A slow frame should never swallow the only visible part of a hit.
      shot.age += shot.age === 0 ? Math.min(dt, shot.duration * 0.32) : dt;
      const u = shot.age / shot.duration;
      if (u >= 1) {
        this.shots.splice(i, 1);
        continue;
      }
      const { type, color, critical } = shot,
        knight = type === 'knight';
      const head = Math.min(1, u * (knight ? 1.52 : 2.6)),
        tail = Math.max(0, (u - 0.21) / 0.79);
      const scale = critical ? 1.33 : 1;
      const strength = scale * (1 - 0.74 * u);
      const steps = slices[type];
      sample(shot, tail, a);
      for (let j = 1; j <= steps; j++) {
        const f = j / steps;
        sample(shot, tail + (head - tail) * f, b);
        axis.subVectors(b, a).cross(this.view).normalize();
        const width = type === 'rook' ? 0.059 : knight ? 0.053 : 0.045;
        const r = width * strength;
        const left = r * (0.23 + (0.77 * (j - 1)) / steps),
          right = r * (0.23 + 0.77 * f);
        this.lines.line(a, b, axis, left, right, color, 0.86 * (1 - u * u));
        this.lines.line(a, b, axis, left * 0.39, right * 0.39, white, 0.93 * (1 - u));
        a.copy(b);
      }
      this.flare(b.x, b.y, b.z, 0.384 * strength, color, 1 - u);
      this.shards.draw(b.x, b.y, b.z, (knight ? 0.129 : 0.072) * strength, u * 7, critical ? lit : white);
      if (head === 1) this.flare(b.x, b.y, b.z, 0.51, color, 0.72 * (1 - u));
    }
  }
  flare(x, y, z, r, color, alpha) {
    this.flashes.square(x, y, z, this.right, this.up, r, color, alpha);
  }
  floor(x, y, z, r, color, alpha, shadow = false) {
    (shadow ? this.shadows : this.rings).square(x, y, z, east, north, r, color, alpha);
  }
  link({ a: p, b: q }, t, combat) {
    const alpha = combat ? 0.29 : 0.74 + 0.1 * Math.sin(t * 3);
    axis.subVectors(q, p).cross(this.view).normalize();
    this.lines.line(p, q, axis, 0.021, 0.021, sun, alpha);
    c.lerpVectors(p, q, 0.5);
    this.shards.draw(c.x, c.y, c.z, combat ? 0.04 : 0.073, t * 1.6, sun);
    c.lerpVectors(p, q, 0.5 + 0.21 * Math.sin(t * 3 + p.x + q.z));
    this.flare(c.x, c.y, c.z, combat ? 0.105 : 0.18, lit, combat ? 0.46 : 0.9);
  }
  finish() {
    this.lines.finish();
    this.shards.finish();
    this.shadows.finish();
    this.rings.finish();
    this.flashes.finish();
  }
}

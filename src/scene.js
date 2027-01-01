import { fitCamera } from './camera.js';
import { miniature, ALLY_SCALE, crests } from './miniatures.js';
import * as T from 'three';
import { Spells } from './effects.js';
import { Pieces } from './instances.js';
import { makePortraits } from './portraits.js';
const { clamp } = T.MathUtils;
import { makeValley } from './world/index.js';
import { makeBoard, markers } from './board.js';
import {
  group,
  mesh,
  box,
  ball,
  texture,
  radial,
  gold,
  flat,
  PI,
  TAU,
  makeGate,
  makeCastle,
  sizes,
} from './models.js';
import { TYPES, inside, sees, links, key } from './game.js';

const v3 = (x, y, z) => new T.Vector3(x, y, z);
const at = (t, h = 0) => v3(t.x - 3.5, h, t.y - 3.5);
const plane = new T.Plane(v3(0, 1, 0), 0);
// The front rank can hide the foot of the one behind it. Give the centre
// of each sculpted piece a stable target before testing individual crowns.
const middle = new T.Plane(v3(0, 1, 0), -0.46);
const target = new T.Vector3();
const cursor = new T.Vector2();
const up = v3(0, 1, 0);
const rand = Math.random;
const glowTex = radial([
  [0, 1],
  [0.09, 0.97],
  [0.25, 0.42],
  [0.55, 0.14],
  [1, 0],
]);
const shadeTex = radial([
  [0, 1],
  [0.33, 0.96],
  [0.58, 0.59],
  [0.8, 0.21],
  [1, 0],
]);
const highlight = texture(128, (c) => {
  c.fillStyle = '#fffb';
  c.fillRect(1, 1, 126, 126);
  c.strokeStyle = '#fff';
  c.lineWidth = 7;
  c.strokeRect(4, 4, 120, 120);
});
const ringTex = texture(256, (c) => {
  for (const [w, r] of [
    [6, 112],
    [2, 123],
    [2, 91],
  ]) {
    c.beginPath();
    c.arc(128, 128, r, 0, TAU);
    c.strokeStyle = '#fff';
    c.lineWidth = w;
    c.stroke();
  }
  c.translate(128, 128);
  c.fillStyle = '#fff';
  for (let i = 0; i < 8; i++) {
    c.rotate(PI / 4);
    c.save();
    c.translate(0, 101);
    c.rotate(PI / 4);
    c.fillRect(-6, -6, 12, 12);
    c.restore();
  }
});
const crosshair = texture(96, (c) => {
  for (const [color, width] of [
    ['#281611c9', 13],
    ['#fff9de', 6],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(48, 48, 31, 0, TAU);
    c.stroke();
  }
  c.fillStyle = '#fffbec';
  c.beginPath();
  c.arc(48, 48, 10, 0, TAU);
  c.fill();
});
const shadowMat = flat(0x170903, 0.94, { map: shadeTex });
const onePlane = new T.PlaneGeometry(1, 1);
const segment = new T.CylinderGeometry(1, 1, 1, 6);
const penumbra = new T.Color(0x12121c);
function floor(parent, x, y, z, size, mat) {
  const b = mesh(parent, onePlane, mat, x, y, z);
  b.scale.setScalar(size);
  b.rotation.x = -PI / 2;
  return b;
}
function glow(parent, x, y, z, size, color, opacity) {
  const g = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color,
      opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  g.position.set(x, y, z);
  g.scale.setScalar(size);
  parent.add(g);
  return g;
}
function beam(parent, a, b, material, r) {
  const d = b.clone().sub(a);
  const o = mesh(parent, segment, material);
  o.scale.set(r, d.length(), r);
  o.position.copy(a).lerp(b, 0.5);
  o.quaternion.setFromUnitVectors(up, d.normalize());
  o.castShadow = false;
  return o;
}
function dispose(root, shared = false) {
  root.traverse((o) => {
    if (!o.material || o.userData.template) return;
    if (!shared && !o.isSprite && o.geometry !== onePlane && o.geometry !== segment) o.geometry.dispose();
    if (o.material === gold || o.material === shadowMat) return;
    if (o.material.map && ![glowTex, shadeTex, highlight, ringTex, crosshair].includes(o.material.map))
      o.material.map.dispose();
    o.material.dispose();
  });
  root.removeFromParent();
}
function piece(parent, type, hostile, compact, rank = 1) {
  const m = miniature(type, hostile, compact, rank);
  m.visible = false;
  m.traverse((o) => {
    o.userData.template = true;
  });
  parent.add(m);
  return m;
}
function ghostPiece(type, rank, compact) {
  const m = miniature(type, false, compact, rank);
  m.scale.setScalar(ALLY_SCALE);
  m.traverse((o) => {
    if (!o.material) return;
    o.material = o.material.clone();
    o.material.transparent = true;
    o.material.opacity = 0.61;
    o.castShadow = false;
  });
  return m;
}
export class Stage {
  constructor(canvas, frame, game) {
    this.canvas = canvas;
    this.frame = frame;
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info');
    this.software =
      !!info && /swiftshader|llvmpipe|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    if (this.software) {
      this.baked = document.createElement('canvas');
      this.baked.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      canvas.before(this.baked);
    }
    makePortraits(this.renderer);
    this.renderer.shadowMap.enabled = !this.software;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(35, 1, 0.1, 80);
    this.ray = new T.Raycaster();
    this.time = 0;
    this.motion = 1;
    this.fxCanvas = document.getElementById('effects');
    this.ctx = this.fxCanvas.getContext('2d');
    this.hemi = new T.HemisphereLight(0xe0f3ff, 0xa7a0b7, 1.26);
    this.scene.add(this.hemi);
    const keyLight = new T.DirectionalLight(0xffedce, 2.29);
    keyLight.position.set(-5.8, 8.6, -4.3);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1536, 1536);
    Object.assign(keyLight.shadow.camera, {
      top: 6.9,
      bottom: -6.9,
      left: -7.1,
      right: 7.1,
      near: 0.1,
      far: 28,
    });
    keyLight.shadow.normalBias = 0.016;
    keyLight.shadow.bias = -0.00032;
    keyLight.shadow.radius = 3;
    this.scene.add(keyLight);
    const rim = new T.DirectionalLight(0xa2d5ff, 0.82);
    rim.position.set(6, 5, -3);
    this.scene.add(rim);
    const front = new T.DirectionalLight(0xffedd7, 0.56);
    front.position.set(0, 3, 7);
    this.scene.add(front);
    this.lights = { keyLight, rim, front };
    this.spells = new Spells(this.scene, { glow: glowTex, shadow: shadeTex, ring: ringTex });
    this.figures = new Pieces(this.scene, this.software);
    this.units = new Map();
    this.towers = new Map();
    this.fx = [];
    this.nums = [];
    this.dust = [];
    for (let i = 0; i < 106; i++)
      this.dust.push({ a: rand() * TAU, x: rand(), y: rand(), r: rand() * 1.7 + 0.3, v: 0.4 + rand() });
    this.hint = group(this.scene);
    this.setup(game);
    Promise.all([
      document.fonts.load('400 32px Contador', '123'),
      document.fonts.load('400 32px Cartel', 'ABC'),
    ])
      .then(() => {
        this.board.userData.repaint();
        if (this.software) this.resize();
        this.draw(0);
      })
      .catch(() => {});
  }
  lightWorld(rebake = true) {
    const { keyLight, rim, front } = this.lights;
    const { endless, map } = this.game;
    this.hemi.color.set(endless ? 0xc1bfff : 0xe0f3ff);
    this.hemi.groundColor.set(endless ? 0xc794e6 : 0xa7a0b7);
    this.hemi.intensity = endless ? 0.97 : 1.26;
    keyLight.color.set(endless ? 0xb7baff : [0xffefd7, 0xf5fbff, 0xffd5ab][map]);
    keyLight.intensity = endless ? 1.88 : 2.29;
    rim.color.set(endless ? 0xa64aff : [0xa2d5ff, 0x88deff, 0xff7b54][map]);
    rim.intensity = endless ? 1.2 : 0.81;
    front.color.set(endless ? 0x7ae6ff : 0xfff0d7);
    front.intensity = endless ? 0.77 : 0.71;
    this.scene.fog.color.set(endless ? 0x382779 : this.valley.land.t.sky);
    if (rebake && this.software && this.w) this.resize();
  }
  setup(game) {
    if (this.map) dispose(this.map);
    this.clearPreview();
    this.towers.clear();
    this.units.clear();
    this.map = group(this.scene);
    this.fx = [];
    this.nums = [];
    this.bonds = [];
    this.spells.reset();
    this.survey = null;
    this.surveyFade = 0;
    this.showSurvey = false;
    this.bondKey = null;
    this.game = game;
    this.board = makeBoard(this.map, game);
    this.valley = makeValley(this.board, this.map, game);
    this.scene.fog = new T.Fog(this.valley.land.t.sky, 24, 36);
    const shade = floor(this.board, 0, -0.543, 0.2, 1, flat(0x060b0a, 0.84, { map: shadeTex }));
    shade.scale.set(13.45, 12.76, 1);
    this.arrows = markers(this.map, game.path);
    this.portal = makeGate(this.map, game.path[0].y - 3.5);
    this.castle = makeCastle(this.map, game.path.at(-1).y - 3.5, this.valley.land.t.roof);
    this.fire = glow(this.portal.p, 0.18, 0.9, 0.42, 2.5, 0xff3610, 0.39);
    this.aura = glow(this.castle.p, 0, 0.92, 0.35, 1.8, 0x46caff, 0.32);
    for (const anchor of [this.portal.p, this.castle.p]) floor(anchor, 0.1, -0.505, 0.1, 2.95, shadowMat);
    this.sparks = [];
    for (const [side, anchor] of [this.portal.p, this.castle.p].entries()) {
      for (let i = 0; i < 13; i++) {
        const a = rand() * TAU;
        this.sparks.push({
          anchor,
          side,
          x: rand() - 0.5,
          a,
          glow: glow(anchor, rand() - 0.5, 0.2, rand() - 0.15, 0.19, side ? 0x72e6ff : 0xff9a0a, 0.9),
        });
      }
    }
    this.lightWorld(false);
    this.resize();
    this.sync();
  }
  resize() {
    const frame = this.frame.getBoundingClientRect();
    // The arrival animation scales the canvas, never the projection.
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    const dpr = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(3300000 / (w * h))));
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.fxCanvas.width = w * dpr;
    this.fxCanvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ratio = w / h;
    const distance = fitCamera(this.camera, w, h, frame);
    this.scene.fog.near = distance + 3.7;
    this.scene.fog.far = distance + 13.8;
    const corner = this.screen(v3(0, -0.04, 4.32));
    document.body.style.setProperty(
      '--boardWidth',
      Math.abs(this.screen(v3(4.39, 0, 4.39)).x - w / 2) * 2 + 'px',
    );
    document.body.style.setProperty('--boardEnd', corner.y + 'px');
    this.boardTop = this.screen(v3(0, 0, -4.32)).y;
    document.body.style.setProperty('--boardTop', this.boardTop + 'px');
    const small = ratio < 1 ? 0.74 : 0.92;
    this.portal.p.scale.setScalar(small);
    this.castle.p.scale.setScalar(small);
    this.portal.p.position.x = ratio < 1 ? -4.53 : -4.882;
    this.castle.p.position.x = ratio < 1 ? 4.39 : 4.8;
    if (this.software) this.bakeBoard(dpr);
  }
  // On CPU WebGL implementations only, retain the static board in a separate
  // layer. Models, trajectories, particles and input still use the same camera.
  bakeBoard(dpr) {
    this.board.traverse((o) => o.layers.set(1));
    this.scene.traverse((o) => {
      if (o.isLight) o.layers.enable(1);
    });
    this.camera.layers.set(1);
    this.renderer.render(this.scene, this.camera);
    this.camera.layers.set(0);
    this.baked.width = this.canvas.width;
    this.baked.height = this.canvas.height;
    this.baked.getContext('2d').drawImage(this.canvas, 0, 0);
    this.renderer.setPixelRatio(Math.min(dpr, Math.max(0.57, Math.sqrt(835000 / (this.w * this.h)))));
  }
  screen(world) {
    const p = world.clone().project(this.camera);
    return { x: (1 + p.x) * 0.5 * this.w, y: (1 - p.y) * 0.5 * this.h };
  }
  // Reserve the level-three silhouette from the first click. Promotion,
  // recoil and hovering must not move action buttons out from under a finger.
  ping(cell) {
    this.pulse(at(cell, 0.09), cell.me ? 0xff8c1f : 0x1defff, 1.3);
    this.burst(at(cell, 0.26), 0xffed56, 18);
  }
  pieceBox(t) {
    const height = crests[t.type] * ALLY_SCALE + 0.071;
    const bottom = at(t, 0);
    const cx = this.screen(bottom).x;
    const top = this.screen(at(t, height)).y;
    const foot = this.screen(bottom.clone().add(v3(0, 0, 0.38 * ALLY_SCALE))).y;
    const mid = at(t, height * 0.45);
    const rim = 0.365 * ALLY_SCALE;
    const left = Math.min(
      this.screen(bottom.clone().add(v3(-rim, 0, 0))).x,
      this.screen(mid.clone().add(v3((t.type === 'knight' ? -0.47 : -0.42) * ALLY_SCALE, 0, 0))).x,
    );
    const right = Math.max(
      this.screen(bottom.clone().add(v3(rim, 0, 0))).x,
      this.screen(mid.clone().add(v3(0.42 * ALLY_SCALE, 0, 0))).x,
    );
    return { cx, cy: (top + foot) / 2, left, right, top, bottom: foot };
  }
  cellAt(x, y, checkPieces = true) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    cursor.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height);
    this.ray.setFromCamera(cursor, this.camera);
    if (checkPieces) {
      const centre = this.ray.ray.intersectPlane(middle, target);
      if (centre) {
        const col = Math.floor(centre.x + 4),
          row = Math.floor(centre.z + 4);
        const dx = centre.x + 3.5 - col,
          dz = centre.z + 3.5 - row;
        if (dx * dx + dz * dz < 0.4 ** 2 && this.game.at(col, row)) return { x: col, y: row };
      }
      let nearest = null,
        distance = Infinity;
      for (const { body, t } of this.towers.values()) {
        // Avoid intersecting thousands of triangles on unrelated files.
        if (centre && (Math.abs(centre.x + 3.5 - t.x) > 1.28 || Math.abs(centre.z + 3.5 - t.y) > 4)) continue;
        const hit = this.ray.intersectObject(body, true)[0];
        if (hit && hit.distance < distance) {
          nearest = { x: t.x, y: t.y };
          distance = hit.distance;
        }
      }
      if (nearest) return nearest;
    }
    const p = this.ray.ray.intersectPlane(plane, target);
    if (!p) return null;
    const u = Math.floor(p.x + 4),
      v = Math.floor(p.z + 4);
    return inside(u, v) ? { x: u, y: v } : null;
  }
  sync() {
    const game = this.game;
    for (const [id, obj] of this.towers)
      if (!game.towers.includes(obj.t)) {
        dispose(obj.root);
        this.towers.delete(id);
      }
    for (const t of game.towers) {
      if (!this.towers.has(t.id)) {
        const root = group(this.map),
          body = piece(root, t.type, false, this.software, t.level);
        this.towers.set(t.id, {
          root,
          body,
          t,
          rank: t.level,
          promotion: 0,
          tint: new T.Color(TYPES[t.type].color),
          shot: 0,
          drop: 0,
          lift: 0,
        });
      }
      const node = this.towers.get(t.id);
      if (node.rank !== t.level) {
        // The invisible picking mesh and the instanced sculpture always
        // change together. Keep the existing transform and firing timer.
        node.body.removeFromParent();
        node.body = piece(node.root, t.type, false, this.software, t.level);
        node.rank = t.level;
      }
      node.root.position.copy(at(t));
      node.root.scale.setScalar(ALLY_SCALE);
    }
    const bondKey = game.towers.map((t) => t.id + '@' + key(t.x, t.y)).join();
    if (this.bondKey !== bondKey) {
      this.bondKey = bondKey;

      this.bonds = [];
      for (const t of game.towers)
        for (const { other } of links(game.towers, t)) {
          if (t.id > other.id) continue;
          const a = at(t, 0.086),
            b = at(other, 0.086);
          this.bonds.push({ a, b });
        }
    }
    for (const [id, obj] of this.units)
      if (!game.units.includes(obj.e)) {
        dispose(obj.root);
        this.units.delete(id);
      }
    for (const e of game.units) {
      if (!this.units.has(e.id)) {
        const root = group(this.map),
          body = piece(root, e.type, true, this.software);
        const ward = mesh(
          root,
          new T.IcosahedronGeometry(0.5, 1),
          flat(0x55ffe9, 0.22, { blending: T.AdditiveBlending }),
          0,
          0.36,
          0,
        );
        ward.scale.y = 1.16;
        ward.visible = false;
        this.units.set(e.id, { e, root, body, tint: new T.Color(), ward });
      }
    }
  }
  setSurvey(data) {
    this.showSurvey = !!data;
    if (data) this.survey = data;
    if (this.motion < 0.5) this.surveyFade = data ? 1 : 0;
  }
  drawSurvey(frameDt, ctx) {
    if (!this.survey) return;
    this.surveyFade = clamp(this.surveyFade + (this.showSurvey ? 1 : -1) * frameDt * 6.4, 0, 1);
    const f = this.surveyFade;
    if (!f) {
      if (!this.showSurvey) this.survey = null;
      return;
    }
    const r = clamp(Math.min(this.w, this.h) * 0.0196, 9, 23) * (0.8 + 0.2 * f);
    ctx.save();
    ctx.globalAlpha = f;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '400 ' + r * 1.14 + 'px Contador,Cartel,sans-serif';
    for (const p of this.survey.cells) {
      const a = this.screen(at(p, 0.075));
      const width = p.count > 9 ? r * 1.25 : r;
      const fill = p.count === 0 ? '#eb3445' : p.count === 1 ? '#e98b14' : '#10904f';
      ctx.fillStyle = '#2a1937';
      ctx.beginPath();
      ctx.ellipse(a.x, a.y + 1, width + 2.6, r + 2.8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, width, r, 0, 0, TAU);
      ctx.fill();
      ctx.lineWidth = p.extra ? 3 : 1.35;
      ctx.strokeStyle = p.extra > 0 ? '#fff469' : p.extra < 0 ? '#ff8b89' : '#fff3c69d';
      ctx.stroke();
      ctx.lineWidth = r * 0.17;
      ctx.strokeStyle = '#321a398c';
      ctx.lineJoin = 'round';
      ctx.strokeText(p.count, a.x, a.y + 0.8);
      ctx.fillStyle = '#fff9da';
      ctx.fillText(p.count, a.x, a.y);
    }
    ctx.restore();
  }
  clearPreview() {
    for (const obj of [...this.hint.children]) dispose(obj, true);
    this.previewKey = '';
    this.ghost = null;
    this.focused = null;
  }
  preview(pos, build, selected) {
    const game = this.game,
      valid = pos && game.free(pos.x, pos.y);
    const hover = pos && game.at(pos.x, pos.y);
    const t = build
      ? valid
        ? { ...pos, id: build.id, type: build.type, level: build.level || 1 }
        : null
      : selected || hover;
    const hash = JSON.stringify([
      t ? null : pos?.x,
      t ? null : pos?.y,
      t?.id,
      t?.type,
      t?.level,
      t?.x,
      t?.y,
      !!build,
      game.towers.length,
    ]);
    if (this.previewKey === hash) return;
    this.clearPreview();
    this.previewKey = hash;
    const mark = (x, y, col, opacity, size = 0.984, ht = 0.046) => {
      const m = flat(col, opacity, { map: highlight });
      return floor(this.hint, x - 3.5, ht, y - 3.5, size, m);
    };
    if (pos && !t) mark(pos.x, pos.y, valid ? 0xfff5ab : 0xff4343, build ? 0.78 : 0.32);
    if (!t) return;
    if (!build) this.focused = t;
    const color = TYPES[t.type].color;
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++) {
        if (!sees(t, x, y)) continue;
        const road = game.road.has(key(x, y));
        mark(x, y, color, road ? 0.88 : 0.51);
        if (road) {
          const m = flat(0xffffff, 0.94, { map: crosshair });
          floor(this.hint, x - 3.5, 0.056, y - 3.5, 0.37, m);
        }
      }
    mark(t.x, t.y, 0xffdf62, 0.85);
    for (const { other } of links(game.towers, t)) {
      beam(this.hint, at(other, 0.13), at(t, 0.13), flat(0xffe26b, 0.87), 0.026);
      mark(other.x, other.y, 0xffcd38, 0.84, 0.99, 0.065);
      glow(this.hint, other.x - 3.5, 0.28, other.y - 3.5, 1.45, 0xffc745, 0.66);
    }
    if (build) {
      this.ghost = ghostPiece(t.type, t.level, this.software);
      this.hint.add(this.ghost);
      this.ghost.position.copy(at(t, 0.14));
    }
  }
  effect(duration, fn) {
    const root = group(this.map);
    const update = fn(root);
    this.fx.push({ life: duration, duration, root, update });
  }
  burst(position, color, count = 14, distance = 0.65) {
    this.spells.scatter(position, color, count, distance, this.motion);
  }
  pulse(position, color, radius = 1.6) {
    this.effect(0.58, (p) => {
      const b = floor(p, position.x, 0.074, position.z, 0.5, flat(color, 0.84, { map: ringTex }));
      return (u) => {
        b.rotation.z = u * 0.59;
        b.scale.setScalar(0.52 + radius * (1 - (1 - u) ** 3));
        b.material.opacity = 1 - u;
      };
    });
  }
  event(event) {
    const { type, t, e, damage, reward, critical } = event;
    const n = t && this.towers.get(t.id);
    if (type === 'place' || type === 'upgrade') {
      if (n && type === 'place') n.drop = 0.44;
      if (n && type === 'upgrade') {
        n.promotion = this.motion < 1 ? 0 : 0.58;
        this.burst(at(t, 0.72), TYPES[t.type].color, 12, 0.54);
      }
      this.pulse(at(t), TYPES[t.type].color);
      this.burst(at(t, 0.25), 0xffcf4e, 18);
      if (type === 'place')
        for (const { other } of links(this.game.towers, t)) {
          this.pulse(at(other), 0xffdf82, 0.96);
          this.burst(at(other, 0.2), 0xffda49, 9, 0.57);
        }
    }
    if (type === 'sell') this.burst(at(t, 0.4), 0xffcd42, 24);
    if (type === 'leak') this.burst(this.castle.p.position.clone().add(v3(0, 0.56, 0)), 0xff2411);
    if (type === 'kill') {
      this.burst(at(e, 0.38), e.type === 'king' ? 0xffce42 : 0xff713b, e.type === 'king' ? 36 : 10);
      this.nums = this.nums.filter((f) => f.id !== e.id);
      if (!reward) return;
      const near = this.nums.find(
        (n) => n.coins && n.time > 0.34 && n.v.distanceToSquared(at(e, 0.86)) < 1.6,
      );
      if (near) {
        near.coins += reward;
        near.msg = '+' + near.coins;
        near.time = near.total;
      } else
        this.nums.push({
          v: at(e, 0.86),
          coins: reward,
          msg: '+' + reward,
          color: '#ffdb5b',
          time: 0.61,
          total: 0.61,
        });
    }
    if (type === 'freeze') {
      this.pulse(v3(0, 0, 0), 0x92eaff, 12);
      for (const e of this.game.units) this.burst(at(e, 0.22), 0x99ecff, 7);
    }
    if (type === 'dash' || type === 'warning') {
      this.pulse(at(e), 0xff1683, 1.05);
      this.burst(at(e, 0.71), 0xff127a, type === 'dash' ? 22 : 10, 0.47);
    }
    if (type === 'spawn' && (e.type === 'king' || e.type === 'empress')) {
      this.pulse(this.portal.p.position, 0xf43521, 2.1);
      this.burst(this.portal.p.position.clone().add(v3(0.53, 0.63, 0.1)), 0xff421a, 24, 1);
    }
    if (type === 'hit') {
      if (n) n.shot = 0.245;
      const color = critical ? '#ffe859' : TYPES[t.type].color;
      const a = at(t, (t.type === 'rook' ? 0.86 : 1.02) * ALLY_SCALE),
        b = at(e, 0.416);
      this.spells.fire(a, b, t.type, critical);
      if (critical) this.pulse(b, color, 0.88);
      if (e.hp > 0) {
        this.burst(b, color, 5, 0.34);
        if (this.motion > 0.5) {
          const prev = this.nums.find((f) => f.id === e.id);
          const total = damage + (prev && prev.time > 0.24 ? prev.amount : 0);
          const special = critical || (prev?.time > 0.24 && prev.critical);
          const f = {
            id: e.id,
            v: at(e, sizes[e.type] * 1.3),
            amount: total,
            critical: special,
            msg: total + (special ? '!' : ''),
            color: special ? '#ffcd42' : '#fff',
            time: 0.44,
            total: 0.44,
          };
          if (prev) Object.assign(prev, f);
          else this.nums.push(f);
        }
      }
    }
  }
  draw(dt, speed = 1) {
    const fxDt = dt * Math.sqrt(speed);
    this.time += dt;
    const time = this.time,
      m = time * this.motion,
      game = this.game;
    this.sync();
    for (const { arrow, i } of this.arrows) {
      const w = Math.pow(0.5 + 0.5 * Math.cos(m * 3.4 - i * 1.12), 3);
      arrow.material.opacity = (game.phase === 'fight' ? 0.19 : 0.61) + 0.39 * w;
      arrow.scale.setScalar(0.88 + 0.21 * w);
    }
    this.valley.update(m);
    this.portal.disk.rotation.z = -m * 1.47;
    this.fire.material.opacity = 0.38 + Math.sin(m * 5) * 0.11;
    this.aura.material.opacity = 0.17 + Math.sin(m * 4) * 0.07;
    this.portal.light.intensity = 3.7 + 0.6 * Math.sin(m * 5);
    const fv = this.castle.flag.geometry.attributes.position;
    for (let i = 0; i < fv.count; i++) {
      const x = fv.getX(i);
      fv.setZ(i, x * 0.188 * Math.sin(10 * x - 5.22 * m + fv.getY(i) * 3));
    }
    fv.needsUpdate = true;
    for (const { a, glow, side, x } of this.sparks) {
      const u = (m * (side ? 0.53 : 0.68) + a) % 1;
      glow.position.set(
        x * 1.8 + 0.14 * Math.sin(m * 3 + a) + 0.21,
        0.34 + u * 1.84,
        0.32 + 0.44 * Math.sin(a),
      );
      glow.material.opacity = Math.sin(u * PI) * 0.88;
    }
    const fx = this.spells;
    fx.begin(this.camera, fxDt);
    for (const bond of this.bonds) fx.link(bond, m, game.phase === 'fight');
    if (this.ghost) this.ghost.position.y = 0.185 + 0.043 * Math.sin(m * 5);
    this.figures.begin();
    for (const node of this.towers.values()) {
      const { body, t, tint, root } = node,
        k = node.shot / 0.245,
        d = node.drop / 0.44;
      node.shot = Math.max(0, node.shot - dt);
      node.drop = Math.max(0, node.drop - dt);
      node.promotion = Math.max(0, node.promotion - dt);
      const promotion = node.promotion / 0.58;
      const arc = Math.sin(promotion * PI);
      const swing = Math.sin(PI * k),
        idle = Math.sin(m * 2.7 + t.id * 3);
      const aim = this.focused === t ? 1 : 0;
      node.lift += (aim - node.lift) * (this.motion < 1 ? 1 : 1 - Math.exp(-dt * 18));
      body.position.y = 0.038 + 0.026 * idle + 0.76 * d * d + 0.11 * swing + 0.09 * node.lift + 0.23 * arc;
      body.rotation.y =
        0.08 * Math.sin(m * 1.83 + t.id) +
        (t.type === 'knight' ? 0.17 : 0) +
        0.43 * arc * Math.sin(promotion * TAU);
      body.rotation.z = 0.064 * swing * idle;
      body.scale.y = 1 + 0.009 * idle - 0.065 * swing + arc * 0.078;
      this.figures.submit(t.type, body, game.endless);
      const { x, z } = root.position,
        r = root.scale.x;
      fx.floor(x, 0.01, z + 0.013, 0.58 * r, shadowMat.color, 0.91, true);
      if (this.software) fx.floor(x + 0.26, 0.007, z + 0.21, 0.65 * r, penumbra, 0.31, true);
      if (this.game.teams) tint.set(t.owner ? 0xff750a : 0x008aff);
      fx.floor(
        x,
        0.013,
        z,
        (this.game.teams ? 0.69 : 0.5) * r,
        tint,
        (t.links.size ? 0.88 : 0.67) + idle * 0.13,
      );
      fx.flare(x, 0.2, z + 0.05, 0.62 * r, tint, 0.24 + 0.26 * k + 0.08 * idle);
      if (promotion > 0) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + promotion * PI;
          fx.flare(
            x + 0.37 * Math.cos(a),
            0.12 + 1.12 * (1 - promotion),
            z + 0.37 * Math.sin(a),
            0.42 * arc,
            i % 2 ? tint : gold.color,
            0.92 * arc,
          );
        }
      }
    }
    for (const { root, e, body, tint, ward } of this.units.values()) {
      root.position.copy(at(e, 0.019));
      const cold = game.frozen > 0 || e.slow > 0;
      const phase = e.d * PI * 2.6;
      root.scale.setScalar(sizes[e.type] * Math.min(1, 0.69 + Math.max(0, e.d + 0.57) * 2));
      body.rotation.y = (e.type === 'rider' ? -0.12 : 0) + 0.17 * Math.sin(phase * 0.5);
      body.rotation.z = Math.sin(phase) * 0.086;
      body.position.y = 0.128 * Math.abs(Math.sin(phase));
      const hit = Math.max(e.flash, 0) * 6;
      body.scale.y = 1 - hit * 0.29;
      this.figures.submit(e.type, body, game.endless);

      ward.visible = e.shielded;
      if (ward.visible) ward.rotation.y = m * 0.79;
      tint.set(
        cold ? 0x42caff : e.mark > 0 ? 0xffd028 : e.shielded ? 0x59ffdd : e.dash > 0 ? 0xfd2199 : 0xff3333,
      );
      const { x, z } = root.position,
        r = root.scale.x;
      fx.floor(x, 0.024, z + 0.02, 0.44 * r, shadowMat.color, 0.91, true);
      fx.floor(x, 0.032, z, 0.4 * r, tint, 0.68);
      fx.flare(
        x,
        0.37 * r,
        z + 0.22 * r,
        0.465 * r,
        tint,
        0.27 + hit * 0.51 + (cold ? 0.31 : 0) + (e.warning > 0 ? 0.6 + 0.37 * Math.sin(m * 13) : 0),
      );
    }
    fx.finish();
    this.figures.finish();
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.life -= fxDt;
      if (f.life <= 0) {
        dispose(f.root, true);
        this.fx.splice(i, 1);
      } else f.update(1 - f.life / f.duration);
    }
    this.renderer.render(this.scene, this.camera);
    this.overlay(fxDt);
  }
  overlay(dt) {
    const c = this.ctx,
      w = this.w,
      h = this.h,
      tm = this.time * this.motion,
      game = this.game;
    c.clearRect(0, 0, w, h);
    if (this.focused) this.highlightSelection(c);
    const text = (message, x, y, color, size = 15) => {
      c.font = '400 ' + size + 'px Contador, Cartel, sans-serif';
      c.textAlign = 'center';
      c.strokeStyle = '#180707cd';
      c.lineWidth = Math.max(2.8, size * 0.24);
      c.lineJoin = 'round';
      c.strokeText(message, x, y);
      c.fillStyle = color;
      c.fillText(message, x, y);
    };
    const scale = clamp(w / 1080, 0.72, 1.35);
    // Reserve room for the HUD and for the most important labels first.
    const occupied = [];
    const fits = (x, y, r, d) =>
      !occupied.some((q) => Math.abs(x - q.x) < q.r + r && Math.abs(y - q.y) < q.d + d);
    const dense = game.units.length >= 9 || game.towers.length > 14;
    const compact = w < 620;
    const barH = compact ? 3 : 4;
    for (const { e } of this.units.values()) {
      const boss = e.type === 'king' || e.type === 'empress';
      const p = this.screen(at(e, sizes[e.type] * 1.18));
      const width = Math.round((boss ? 42 : compact ? 22 : 26) * scale);
      let y = Math.round(p.y);
      for (let j = 0; j < 4 && !fits(p.x, y, width * 0.5 + 1, barH); j++) y -= barH + 4;
      const x = Math.round(p.x - width / 2);
      const ratio = Math.max(0, e.hp / e.max);
      occupied.push({ x: p.x, y: y + 1, r: width * 0.5 + 2, d: e.warning > 0 ? 14 : barH });
      c.fillStyle = boss ? '#53214b' : '#34182e';
      c.beginPath();
      c.roundRect(x - 1, y - 1, width + 2, barH + 2, 2);
      c.fill();
      c.fillStyle = game.frozen > 0 ? '#99ecff' : e.shielded ? '#27e4c0' : boss ? '#ff3e87' : '#ff5743';
      c.fillRect(x, y, width * ratio, barH);
      c.fillStyle = '#fffb';
      c.fillRect(x, y, width * ratio, 1);
      if (e.warning > 0) text('!', p.x, y - 3, '#ffb8f5', 21 * scale);
      else if (e.stun > 0) text('✦', p.x, y - 2, '#ffec82');
    }
    c.globalAlpha = game.phase === 'fight' && dense ? 0.64 : 1;
    for (const t of game.towers) {
      if (t.level <= 1) continue;
      const p = this.screen(at(t, 0.05).add(v3(0, 0, 0.35)));
      if (fits(p.x, p.y, 11 * scale, 4))
        text(t.level === 2 ? '★★' : '★★★', p.x, p.y + 4, '#ffe664', 10 * scale);
    }
    if (dt) for (const n of this.nums) n.time -= dt;
    this.nums = this.nums.filter((n) => n.time > 0);
    const priority = (n) => (n.coins ? 3 : n.critical ? 2 : 1);
    this.nums.sort((a, b) => priority(b) - priority(a) || b.time - a.time);
    let shown = 0;
    const allowed = compact ? 5 : dense ? 8 : 12;
    for (const n of this.nums) {
      if (shown >= allowed) break;
      const p = this.screen(n.v),
        u = 1 - n.time / n.total;
      const central = Math.abs(p.x - w / 2) < Math.min(186, w * 0.31);
      const band = this.boardTop + (central ? 17 : 0);
      const size = Math.round((n.critical || n.coins ? 16 : dense ? 13.5 : 15) * scale);
      const width = n.msg.length * size * 0.34 + 3;
      const y = Math.max(band, p.y - 22 * u) - size * 0.48;
      const x = p.x;
      // Try both sides of the target instead of stacking text over a boss.
      const options = [
        [0, 0],
        [width + 7, 0],
        [-width - 7, 0],
        [0, -size - 3],
      ];
      const target = options.find(
        ([dx, dy]) => y + dy >= band - size * 0.6 && fits(x + dx, y + dy, width, size * 0.54),
      );
      if (!target) continue;
      p.x = x + target[0];
      p.y = y + target[1];
      occupied.push({ x: p.x, y: p.y, r: width, d: size * 0.54 });
      shown++;
      c.globalAlpha = Math.min(1, n.time * 6);
      text(n.msg, p.x, p.y + size * 0.46, n.color, size);
    }
    c.globalAlpha = 1;
    this.forest(c, w, h, tm);
    this.drawSurvey(dt, c);
  }
  highlightSelection(c) {
    // The other end of the card's pointer. Four inlaid corners stay legible
    // above neighbouring crowns even on a completely occupied board.
    const t = this.focused;
    const r = 0.438 + (this.motion === 1 ? 0.023 * Math.cos(this.time * 4.8) : 0);
    const tile = this.screen(at(t).add(v3(0.5, 0, 0))).x - this.screen(at(t)).x;
    const line = clamp(tile * 0.092, 1.6, 3.9);
    c.save();
    c.lineJoin = c.lineCap = 'round';
    c.beginPath();
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const project = (u, v) => this.screen(at(t, 0.073).add(v3(x * u, 0, z * v)));
        const a = project(r - 0.142, r),
          p = project(r, r),
          b = project(r, r - 0.19);
        c.moveTo(a.x, a.y);
        c.lineTo(p.x, p.y);
        c.lineTo(b.x, b.y);
      }
    c.lineWidth = line * 1.9;
    c.strokeStyle = '#6f3514';
    c.stroke();
    c.lineWidth = line;
    c.strokeStyle = '#fff08a';
    c.stroke();
    c.restore();
  }
  forest(c, w, h, tm) {
    // Motes drift across the scene, with smaller, dimmer spots over the board.
    c.globalCompositeOperation = 'lighter';
    const snowy = this.game.map === 1,
      embers = this.game.map === 2,
      endless = this.game.endless;
    const glow = endless
      ? ['#eefaff', '#a0f4ff', '#a88bff8a']
      : embers
        ? ['#fffbb0', '#ffac32', '#ff634089']
        : ['#fffec7', '#ffdf55', '#ffc84473'];
    const direction = snowy && !endless ? 0.064 : embers ? -0.052 : -0.018;
    for (const { a, x, y, r, v } of this.dust) {
      const xx = x * w + Math.sin(tm * v + a) * 28,
        yy = ((1 + ((y + tm * direction * v) % 1)) % 1) * h;
      const intensity = (0.51 + 0.49 * Math.sin(tm * v * 2 + a)) * (Math.abs(x - 0.5) < 0.29 ? 0.24 : 0.8);
      c.globalAlpha = intensity;
      if (snowy && !endless) {
        c.fillStyle = '#ccf6ff';
        c.beginPath();
        c.arc(xx, yy, r * 1.22, 0, TAU);
        c.fill();
        if (r < 1.6) continue;
      }
      const g = c.createRadialGradient(xx, yy, 0, xx, yy, r * 6);
      g.addColorStop(0, glow[0]);
      g.addColorStop(0.15, glow[1]);
      g.addColorStop(0.32, glow[2]);
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(xx - r * 6, yy - r * 6, r * 12, r * 12);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
}

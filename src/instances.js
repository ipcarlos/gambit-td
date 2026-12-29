import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// With software WebGL use the same sculpture with fewer segments. Project the
// lights on the vertices once. The figures still move, rotate and cast spells
// in 3D, and the same camera and geometry serve the picking ray.
const sky = new T.Vector3(-0.44, 0.78, -0.46).normalize();
const rim = new T.Vector3(0.79, 0.62, -0.51).normalize();
const front = new T.Vector3(0.04, 0.31, 0.89).normalize();
const shine = new T.Vector3(-0.35, 0.93, 0.35).normalize();
const normal = new T.Vector3();
function painted(figure, night) {
  const parts = figure.children.map(({ geometry, material }) => {
    const g = geometry.clone(),
      n = g.attributes.normal;
    const colors = new T.BufferAttribute(new Float32Array(3 * n.count), 3);
    const c = material.color,
      e = material.emissive;
    for (let i = 0; i < n.count; i++) {
      normal.fromBufferAttribute(n, i).normalize();
      const day =
        0.275 +
        0.16 * normal.y +
        0.74 * Math.max(0, sky.dot(normal)) +
        0.27 * Math.max(0, rim.dot(normal)) +
        0.29 * Math.max(0, front.dot(normal));
      const spec = Math.pow(Math.max(0, shine.dot(normal)), 14) * 0.66;
      const occlusion = 0.61 + 0.39 * Math.min(1, g.attributes.position.getY(i) * 3.47);
      const l = e ? day * occlusion : 1;
      colors.setXYZ(
        i,
        c.r * l * (night ? 0.71 : 1.04) + (e?.r || 0) + spec,
        c.g * l * (night ? 0.66 : 0.97) + (e?.g || 0) + spec * 0.85,
        c.b * l * (night ? 1.19 : 0.98) + (e?.b || 0) + spec * 0.78,
      );
    }
    g.setAttribute('color', colors);
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    return g;
  });
  const all = mergeGeometries(parts, false);
  const geometry = mergeVertices(all, 0.0002);
  all.dispose();
  for (const part of parts) part.dispose();
  return { geometry, material: new T.MeshBasicMaterial({ vertexColors: true }) };
}

export class Pieces {
  constructor(scene, software) {
    this.scene = scene;
    this.software = software;
    this.batches = new Map();
  }
  bucket(type, figure, night) {
    const key = (figure.userData.variant || type) + (this.software && night ? '-night' : '');
    if (!this.batches.has(key)) {
      const parts = this.software ? [painted(figure, night)] : figure.children;
      const meshes = parts.map((part) => {
        const obj = new T.InstancedMesh(part.geometry, part.material, 64);
        obj.frustumCulled = false;
        obj.castShadow = !this.software;
        obj.receiveShadow = !this.software;
        obj.count = 0;
        obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
        this.scene.add(obj);
        return obj;
      });
      this.batches.set(key, meshes);
    }
    return this.batches.get(key);
  }
  begin() {
    for (const meshes of this.batches.values()) for (const mesh of meshes) mesh.count = 0;
  }
  submit(type, figure, night) {
    const meshes = this.bucket(type, figure, night);
    figure.updateWorldMatrix(true, false);
    for (const mesh of meshes) mesh.setMatrixAt(mesh.count++, figure.matrixWorld);
  }
  finish() {
    for (const meshes of this.batches.values())
      for (const mesh of meshes) {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) {
          mesh.instanceMatrix.clearUpdateRanges();
          mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
  }
}

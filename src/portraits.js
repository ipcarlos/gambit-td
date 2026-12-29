import * as T from 'three';
import { miniature } from './miniatures.js';
import { KEYS, FOES, GIFTS } from './game.js';
import { collectible } from './relics.js';

// Photograph the actual 3D miniatures from a low studio angle. No parallel icon
// models to drift out of step when the in-world silhouettes change.
export function makePortraits(renderer) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.56, 0.56, 0.67, -0.67, 0.1, 15);
  camera.position.set(0, 1.3, 5);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  scene.add(new T.HemisphereLight(0xfffaf3, 0x8293c9, 1.82));
  for (const [color, value, x, y, z] of [
    [0xffebce, 2.4, -3, 5, 4],
    [0xeeffff, 3.8, 3, 2, -3],
    [0xfbbe6f, 0.87, -3, 2, -3],
  ]) {
    const light = new T.DirectionalLight(color, value);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const lastRatio = renderer.getPixelRatio(),
    size = renderer.getSize(new T.Vector2());
  renderer.setPixelRatio(1);
  renderer.setSize(230, 280, false);
  const faces = KEYS.flatMap((type) => [1, 2, 3].map((level) => ({ type, level }))).concat(
    Object.keys(FOES).map((type) => ({ type, level: 1 })),
  );
  for (const { type, level } of faces) {
    const fig = miniature(type, !KEYS.includes(type), false, level);
    fig.rotation.y = type === 'knight' ? 0.21 : type === 'rider' ? -0.73 : -0.1;
    const bb = new T.Box3().setFromObject(fig);
    const fit = Math.min(1.02 / (bb.max.x - bb.min.x), 1.24 / (bb.max.y - bb.min.y));
    fig.scale.multiplyScalar(fit);
    fig.position.copy(bb.getCenter(new T.Vector3())).multiplyScalar(-fit);
    scene.add(fig);
    renderer.render(scene, camera);
    document.documentElement.style.setProperty(
      '--' + type + (level === 1 ? '' : '-' + level),
      'url(' + renderer.domElement.toDataURL('image/png') + ')',
    );
    scene.remove(fig);
  }
  const studio = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.05, 12);
  studio.position.set(0, 0, 4);
  studio.lookAt(0, 0, 0);
  renderer.setSize(236, 236, false);
  for (const id of Object.keys(GIFTS).concat('trophy')) {
    const fig = collectible(id);
    if (id === 'trophy') renderer.setSize(520, 520, false);
    const bb = new T.Box3().setFromObject(fig, true),
      dims = bb.getSize(new T.Vector3());
    const fit = 0.943 / Math.max(dims.x, dims.y);
    fig.scale.multiplyScalar(fit);
    fig.position.copy(bb.getCenter(new T.Vector3())).multiplyScalar(-fit);
    scene.add(fig);
    renderer.render(scene, studio);
    document.documentElement.style.setProperty(
      '--prize-' + id,
      'url(' + renderer.domElement.toDataURL('image/png') + ')',
    );
    scene.remove(fig);
    fig.traverse((child) => child.geometry?.dispose());
  }
  renderer.setPixelRatio(lastRatio);
  renderer.setSize(size.x, size.y, false);
}

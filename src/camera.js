import { Vector3, MathUtils } from 'three';
// The HUD reserves a frame for the board. Fit its back and front rims
// inside that frame while leaving breathing room for the portal and castle.
export function fitCamera(cam, w, h, frame) {
  const ratio = w / h;
  const angle = (MathUtils.clamp(44 + (1.6 - ratio) * 18, 39, 61) * Math.PI) / 180,
    distance = ratio < 1 ? 26 : 21;
  cam.aspect = ratio;
  cam.position.set(0, distance * Math.sin(angle), distance * Math.cos(angle));
  cam.lookAt(0, 0, 0);
  cam.fov = 35;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  const a = new Vector3(0, 0.1, -4.38).project(cam).y,
    b = new Vector3(0, -0.52, 4.41).project(cam).y;
  const bound = ratio < 1 ? 5.03 : 5.69;
  const width = new Vector3(bound, 1.2, 2.79).project(cam).x;
  const factor = Math.min(((frame.height / h) * 2) / (a - b), 1 / width);
  cam.fov = (2 * Math.atan(Math.tan((35 * Math.PI) / 360) / factor) * 180) / Math.PI;
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[9] = (a + b) * factor * 0.5 + (frame.top + frame.bottom) / h - 1;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.updateMatrixWorld(true);
  return distance;
}

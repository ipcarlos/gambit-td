import * as T from 'three';
import {model} from './models.js';
import {KEYS, FOES} from './game.js';

// Photograph the actual 3D miniatures from a low studio angle. No parallel icon
// models to drift out of step when the in-world silhouettes change.
export function makePortraits(renderer) {
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.56,.56,.67,-.67,.1,15);
 camera.position.set(0,1.30,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 scene.add(new T.HemisphereLight(0xfffaf3,0x8293c9,1.82));
 for(const [color,value,x,y,z] of [[0xffebce,2.4,-3,5,4],[0xeeffff,3.8,3,2,-3],[0xfbbe6f,.87,-3,2,-3]]){
    const light=new T.DirectionalLight(color,value);
    light.position.set(x,y,z);scene.add(light);
 }
 const lastRatio=renderer.getPixelRatio(),size=renderer.getSize(new T.Vector2());
 renderer.setPixelRatio(1);
 renderer.setSize(230,280,false);
 for(const type of KEYS.concat(Object.keys(FOES))) {
   const fig=model(type,!KEYS.includes(type));
   fig.rotation.y=type==='knight'?.21:type==='rider'?-.73:-.1;
   const bb=new T.Box3().setFromObject(fig);
   const fit=Math.min(1.02/(bb.max.x-bb.min.x),1.24/(bb.max.y-bb.min.y));
   fig.scale.multiplyScalar(fit);
   fig.position.copy(bb.getCenter(new T.Vector3())).multiplyScalar(-fit);
   scene.add(fig);
   renderer.render(scene,camera);
   document.documentElement.style.setProperty('--'+type,'url('+renderer.domElement.toDataURL('image/png')+')');
   scene.remove(fig);
 }
 renderer.setPixelRatio(lastRatio);renderer.setSize(size.x,size.y,false);
}

import * as T from 'three';
import { seedRandom, TAU } from '../models.js';
import { Clay, blend } from './sculpt.js';

const vertex = `
 varying vec2 stream;
 varying vec3 worldPos;
 varying vec3 tint;
 void main(){
   stream=uv;
   worldPos=position;
   tint=color;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragment = `
 varying vec2 stream;
 varying vec3 worldPos;
 varying vec3 tint;
 uniform vec3 foam;
 uniform vec3 deep;
 uniform float time;
 uniform float lava;

 float rand(vec2 p){
   p=fract(p*vec2(.1031,.0793));
   p+=dot(p,p.yx+19.2);
   return fract((p.x+p.y)*p.x);
 }
 float noise(vec2 p){
   vec2 i=floor(p);
   vec2 f=fract(p);
   f=f*f*(3.-2.*f);
   float ab=mix(rand(i),rand(i+vec2(1.,0.)),f.x);
   float cd=mix(rand(i+vec2(0.,1.)),rand(i+vec2(1.,1.)),f.x);
   return mix(ab,cd,f.y);
 }
 void main(){
   vec2 p=stream;
   float t=time*mix(1.,.51,lava);
   float ripples=noise(vec2(p.x*7.+t*.42,p.y*11.-t*3.4));
   float broad=noise(vec2(p.x*4.+ripples*.16,p.y*2.-t*1.55));
   float pool=noise(vec2(p.x*2.7+.3*broad,p.y*3.-t*.7));
   float fall=1.-smoothstep(.0,.13,abs(worldPos.z+2.42)-.15);
   fall=max(fall,1.-smoothstep(.0,.12,abs(worldPos.z+5.68)-.28));
   fall=max(fall,1.-smoothstep(.0,.13,abs(worldPos.z-3.68)-.15));
   float edge=smoothstep(.57,1.05,abs(p.x)+.215*broad);
   float f=noise(vec2(p.x*26.+broad*.56,p.y*1.91-t*4.8));
   float ridge=pool*.55+ripples*.24+broad*.34;
   float line=smoothstep(.80,.86,ridge);
   float splash=smoothstep(.0,.34,.34-abs(worldPos.z+2.03)+.18*broad);
   float shore=smoothstep(.83,1.01,edge+.2*broad);
   vec3 col=mix(deep,tint,.32+ridge*.54);
   col=mix(col,foam,line*.58+edge*.38+shore*.46);
   col=mix(col,mix(tint,foam,f*.96+.06),fall);
   col=mix(col,foam,splash*smoothstep(.28,.91,f+broad*.54));
   if(lava>.5){
     col=mix(deep,tint,smoothstep(.3,.55,ridge));
     col=mix(col,foam,smoothstep(.56,.9,ridge+fall*f*.38));
     col=mix(col,deep,smoothstep(.74,.97,edge*pool+.12));
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`;
export function makeWater(parent, land, wind) {
  const { t, river, waterY, wide } = land,
    hot = t.id === 'forge';
  const water = new Clay(),
    uv = [];
  const step = 0.065,
    length = 295;
  let prevY = 0,
    d = 0;
  for (let j = 0; j <= length; j++) {
    const z = -10 + j * step,
      y = waterY(z);
    if (j) d += Math.hypot(step, y - prevY);
    prevY = y;
    for (let i = 0; i < 9; i++) {
      const lateral = (i - 4) / 4;
      const amp = lateral * wide(z);
      const k = water.v(
        river(z) + amp,
        y,
        z,
        blend(t.water, t.foam, 0.085 * Math.cos(z * 0.99 + amp * 1.3) + 0.12),
      );
      uv.push(lateral, d);
      if (j && i) water.quad(k - 10, k - 1, k, k - 9);
    }
  }
  const mat = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      time: wind,
      foam: { value: new T.Color(t.foam) },
      deep: { value: new T.Color(hot ? 0xd1261d : 0x0348b1) },
      lava: { value: hot ? 1 : 0 },
    },
    vertexColors: true,
    side: T.DoubleSide,
  });
  const obj = water.mesh(parent, { material: mat, cast: false, receive: false });
  obj.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
}
export function ripplePoints(parent, land, wind) {
  const { t, river, waterY, wide } = land;
  const hot = t.id === 'forge';
  const rand = seedRandom(222);
  const count = 82;
  const xyz = new Float32Array(count * 3);
  const vel = Array.from({ length: count }, () => [rand() * TAU, rand(), rand()]);
  const buffer = new T.BufferGeometry();
  buffer.setAttribute('position', new T.BufferAttribute(xyz, 3));
  const mat = new T.PointsMaterial({
    color: t.foam,
    transparent: true,
    opacity: 0.81,
    size: 0.065,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const points = new T.Points(buffer, mat);
  points.frustumCulled = false;
  parent.add(points);
  return () => {
    const time = wind.value;
    for (let i = 0; i < count; i++) {
      const [a, b, c] = vel[i],
        pulse = (time * (hot ? 0.53 : 1.55) + b) % 1;
      const z = -2.21 + 0.53 * pulse + 0.18 * c;
      xyz[3 * i] = river(z) + wide(z) * 0.86 * Math.cos(a);
      xyz[3 * i + 1] = waterY(z) + 0.055 + (hot ? 0.67 : 0.28) * (c + 0.31) * Math.sin(Math.PI * pulse);
      xyz[3 * i + 2] = z;
    }
    buffer.attributes.position.needsUpdate = true;
  };
}

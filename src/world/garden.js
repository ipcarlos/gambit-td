import {PI,TAU,seedRandom} from '../models.js';
import {Clay,tint,blend,clamp,choose} from './sculpt.js';
const {sin,cos,hypot,min,max,abs}=Math;
export function makeGarden(parent,land,wind){
 const {t,height,river,wide,waterY,door,keep,lane,rDistance,occlusion}=land;
 const rock=new Clay(),forest=new Clay(),ground=new Clay(),blooms=new Clay();
 const rand=seedRandom(362+land.t.id.length*31);
 const ice=t.id==='ice',heat=t.id==='forge';
 const tintAtTree=()=>choose(rand,t.pines);
 const clear=(x,z)=>min(rDistance(x,z),max(abs(x),abs(z))-4.37,
   hypot(x+4.94,z-door)-.65,hypot(x-4.9,z-keep)-.7);
 function boulder(x,z,size,h=.84,baseY=height(x,z),moss=rand()<.49) {
   const c=choose(rand,t.stone), n=5+Math.floor(rand()*3);
   const shift=(rand()-.5)*size*.6, theta=rand()*3, ry=size*h;
   const uneven=Array.from({length:n},()=>[.77+rand()*.32,(rand()-.52)*ry*.19]);
   const color=tint(c,.74+rand()*.39);
   const roof=moss?(ice?0xf9fcff:heat?0x764969:0x9acf2d):tint(color,1.21);
   rock.turn(x,z,[[baseY-ry*.37,size*.88,tint(c,.54)],[baseY+.32*ry,size,color],
    [baseY+.78*ry,size*.77,color,shift*.7],[baseY+ry,size*(.37+rand()*.26),roof,shift]],n,theta,.79+rand()*.31,
    i=>uneven[i]);
   occlusion.push([x,z,size*1.12,.66]);
 }
 function spike(x,z,r,h,dx,dz,c) {
   const y=height(x,z);
   rock.turn(x,z,[[y-.11,r,tint(c,.48)],[y+.2*h,r*1.04,c,dx*.2,dz*.2],
       [y+.79*h,r*.83,blend(c,0xffffff,.16),dx*.74,dz*.74],[y+h,.009,blend(c,0xffffff,.78),dx,dz]],6,x,.8,(i)=>[1,0,i%2?1:.64]);
 }
 function stones(x,z,r){
   const crystal=ice?0x19dbff:heat?0xff5421:0x54e8ec;
   for(let j=0;j<7;j++){
     const a=rand()*TAU,d=r*(.32+.34*rand()),s=r*(.13+.095*rand());
     spike(x+sin(a)*d,z+cos(a)*d,s,r*(.66+rand()*.65),sin(a)*r*.34,cos(a)*r*.34,crystal);
   }
   spike(x,z,r*.26,1.62*r,-.28*r,.03,crystal);
   occlusion.push([x,z,r,.61]);
 }
 function pine(x,z,s,short=false){
    const y=height(x,z), [deep,light]=tintAtTree(),lateral=s*(rand()-.5)*.11;
    const spread=(short?.36:.29)*s*(.87+.28*rand());
    forest.turn(x,z,[[y-s*.09,.109*s,tint(t.bark,.65)],[y+s*.11,.068*s,t.bark],[y+s*.54,.047*s,tint(t.bark,.8)]],7,x);
    const tiers=short?3:4;
    for(let i=0;i<tiers;i++) {
      const part=i/(tiers-1),a=rand()*PI;
      const base=y+s*(.155+part*.474);
      const h=s*(.38+.06*rand()-part*.021),radius=spread*(1-part*.41);
      const dark=blend(deep,light,part*.27),mint=blend(deep,light,.72+part*.24);
      const dx=lateral*(.36+part*.64);
      const jagged=(k,j,angle)=>{
        const needle=k%2?-1:1;
        return [1+.074*needle+.072*sin(3*angle+z),j<2?(-.061*needle+.031*sin(x+angle*4))*h:0,1+sin(angle*4)*.09];
      };
      forest.turn(x+dx,z,[[base-h*.05,radius*.32,tint(dark,.64),0,0,.009],
       [base,radius,dark,0,0,.016],[base+h*.245,radius*.81,mint,0,0,.032],
       [base+h*.71,radius*.325,mint,dx*.093,0,.044],[base+h,radius*.026,light,dx*.15,0,.061]],12,a,1,jagged,false);
      if(ice){
        forest.turn(x+dx,z,[[base+h*.19,radius*.91,0x8dbbf7,0,0,.03],[base+h*.32,radius*.815,0xf2fbff,0,0,.03],[base+h*.78,radius*.28,0xffffff,dx*.09,0,.044],
        [base+h*1.04,radius*.027,0xe8f7ff,dx*.14,0,.06]],12,a,1,jagged,false);
      }
    }
    occlusion.push([x,z,spread*1.11,.76]);
 }
 function tuft(x,y,z,s,c1,c2){
   const angle=rand()*TAU;
   for(let i=0;i<5;i++){
      const a=angle+i*2.39,k=s*(.39+rand()*.62),width=k*(.095+rand()*.12),v=sin(a),w=cos(a),lean=rand()*.79+.16;
      const l=ground.v(x-width*w,y-.025,z+width*v,c1),r=ground.v(x+width*w,y-.025,z-width*v,c1);
      const edge=ground.v(x+k*v*lean,y+k,z+k*w*lean,c2,.04);
      ground.tri(l,r,edge);
   }
 }
 function lobe(x,y,z,s,c,l,n=7){
   const squish=.71+rand()*.23;
   forest.turn(x,z,[[y-s*.58,s*.55,tint(c,.56),0,0,.022],[y-s*.2,s*.91,c,0,0,.037],
    [y+s*.21,s,blend(c,l,.52),0,0,.058],[y+s*.57,s*.81,l,0,0,.062],[y+s*.83,s*.33,tint(l,1.095),0,0,.072]],n,x+y,squish,(i,j,a)=>[1+.075*sin(a*3+12*z),s*.073*cos(a*3+y),1]);
 }
 function oak(x,z,s) {
   const y=height(x,z),[deep,sun]=choose(rand,t.leaves);
   const offset=.145*s*sin(x+z);
   forest.turn(x,z,[[y-.13*s,.152*s,tint(t.bark,.5)],[y+.094*s,.104*s,t.bark],
    [y+.31*s,.074*s,t.bark,-offset*.44],[y+.563*s,.052*s,t.bark,offset*.24],[y+.83*s,.012*s,t.bark,offset]],8);
   for(let k=0;k<5;k++) {
     const a=TAU*k/5+z,dx=sin(a)*s*.245,dz=cos(a)*s*.21;
     const h=y+s*(.54+rand()*.19);
     forest.beam([x-offset*.34,y+.35*s,z],[x+dx,h,z+dz],.066*s,.021*s,t.bark,tint(t.bark,.72));
     lobe(x+dx,h,z+dz,s*(.168+.078*rand()),deep,blend(deep,sun,.49+.4*rand()));
   }
   lobe(x+offset,y+.78*s,z,s*.323,deep,sun,9);
   lobe(x+offset-.14*s,y+s*.844,z+.1*s,s*.16,blend(deep,sun,.3),sun);
   occlusion.push([x,z,s*.48,.74]);
 }
 function bush(x,z,r) {
   const y=height(x,z);
   const [c,l]=choose(rand,t.leaves);
   lobe(x,y+r*.49,z,r,c,l);
   lobe(x+r*.68,y+r*.25,z+r*.39,r*.64,c,l);
   lobe(x-r*.69,y+r*.29,z+r*.21,r*.56,c,blend(c,l,.85));
   occlusion.push([x,z,r*1.29,.56]);
 }
 function mushroom(x,z,s){
    const y=height(x,z);
    blooms.turn(x,z,[[y-.02,s*.235,0xb9975a],[y+s*.67,s*.17,0xffeee0]],6);
    blooms.turn(x,z,[[y+s*.57,s*.51,0xffbb95],[y+s*.71,s*.665,0xe43429],[y+s,s*.472,0xfa4931],[y+s*1.16,s*.154,0xff7553]],9,x,.87);
    for(let j=0;j<4;j++) {
      const a=rand()*TAU;
      blooms.dot(x+sin(a)*s*.36,y+s*1.058,z+cos(a)*s*.316,s*.10,0xfff0b5,.46,.91,4);
    }
 }
 function flowers(x,z,r){
   const petals=choose(rand,t.flowers);
   for(let i=0;i<3+rand()*3;i++){
     const a=rand()*TAU,d=r*rand(),cx=x+d*cos(a),cz=z+d*sin(a),s=.023+rand()*.036;
     const y=height(cx,cz)+s*2.39;
     for(let j=0;j<5;j++){
       const q=TAU*j/5;
       blooms.dot(cx+s*sin(q),y+s*.4,cz+s*cos(q),s*.8,petals,.71,.95,4);
     }
     blooms.dot(cx,y+s*.59,cz,s*.66,0xffdf36,.81,1,4);
     tuft(cx,y-s*2.46,cz,s*3.2,t.low,t.light);
   }
 }
 // A rim of cut granite blocks supports the wooden board above the grass.
 for(let i=0;i<4;i++){
   for(let j=0;j<13;j++){
     const x=-4.05+j*.68,z=4.315;
     const a=i*PI/2,c=cos(a),s=sin(a);
     rock.block(x*c+z*s,-.512,z*c-x*s,.651+rand()*.016,.305,.32,tint(t.stone[1],.74+rand()*.25),a,.047);
   }
 }
 // The taller masses are composed by hand so the silhouette frames the chessmen.
 const groves=[
 [-6.65,-4.24,2.52],[-5.65,-5.04,1.82],[-7.6,-4.1,2.14],[-7.9,-1.27,2.48],
 [-6.94,.13,1.87],[-7.8,1.21,2.35],[-6.93,2.08,1.5],[-5.76,3.8,1.62],
 [-6.49,4.52,2.33],[-5.99,5.51,2.07],[-5.21,5.05,1.17],
 [5.06,-4.83,1.8],[5.41,-3.64,1.58],[4.86,-6.32,2.18],[7.83,-5.02,2.29],
 [5.04,-1.58,1.38],[7.8,.22,1.98],[7.6,2.21,2.39],[6.58,4.12,2.27],[5.9,5.15,1.85],
 [5.09,4.79,1.56],[4.41,5.31,1.31],[-4.53,5.76,1.47],
 [-4.18,-5.53,1.36],[-3.79,-6.16,1.6],[3.77,-5.56,1.16],[3.1,-6.56,1.88]
 ];
 for(const [x,z,s] of groves)if(clear(x,z)>.29&&lane(x,z)<.62)pine(x,z,s);
 const oakSites=[[-7.24,-1.83,2.18],[-5.4,.33,1.58],[-7.38,3.45,2.2],[5.13,-2.61,1.52],[7.83,1.04,2.37],[6.47,5.22,1.98],[-2.8,-5.24,1.34],[1.6,-5.54,1.61],[3.5,5.49,1.49]];
 for(const [x,z,s] of oakSites)if(clear(x,z)>.46&&lane(x,z)<.18)oak(x,z,s);
 for(let i=0;i<178;i++){
    const x=(rand()-.5)*28,z=rand()*22-14;
    if((abs(x)<8.6&&z>-6.7&&z<6.45)||clear(x,z)<.44)continue;
    const s=1+rand()*2.36;
    if(z>6)pine(x,z,s*.58,true);
    else if(rand()<.71)pine(x,z,s);else oak(x,z,s);
 }
 for(let i=0;i<100;i++){
   const x=(rand()-.5)*19,z=rand()*15-8;
   if(clear(x,z)<.19||lane(x,z)>.25)continue;
   if(abs(x)<6.8&&x<0&&z>-.95&&z<2.8)continue;
   if(abs(x)<2&&z<-4.3&&z>-6.4)continue;
   if(rand()>.46)bush(x,z,.16+rand()*.25);
   else boulder(x,z,.15+rand()*.48);
 }
 for(let j=0;j<2;j++)for(let i=0;i<33;i++){
   const z=-6.4+.373*i+rand()*.19,side=j===0?-1:1;
   const x=river(z)+side*(wide(z)+rand()*.31-.08);
   if(x<4.8||hypot(x-4.8,z-keep)<.93)continue;
   const s=.118+rand()*.29,h=waterY(z);
   boulder(x,z,s,1.06,Math.max(h-.07,height(x,z)-.06),rand()<.5);
   if(rand()<.45)tuft(x+side*.31,height(x+side*.31,z),z,s*.82,t.low,t.light);
 }
 for(const zz of [-2.57,-5.91]){
   for(const side of [-1,1]) {
      const x=river(zz)+side*(wide(zz)*.95);
      for(let i=0;i<3;i++){
       const y=waterY(zz+.63),r=.46+rand()*.19;
       boulder(x+i*.32*side,zz+.31-rand()*.48,r,2.91+rand()*.95,y,true);
      }
   }
 }
 if(ice||heat) {
  for(const [x,z,s] of [[-5.8,2.81,.59],[-6.1,-3.7,.74],[5.45,-1,.54],[4.89,4,.72],[-2.8,-5.6,.59],[3.59,-4.91,.4]])
    if(clear(x,z)>.29)stones(x,z,s);
 }
 for(let i=0;i<6;i++)boulder(-7.3+rand()*.32, -3.48+i*.69,.51+rand()*.37,1.2+rand(),-.27);
 for(let i=0;i<770;i++){
   const x=rand()*18-9,z=rand()*14.1-7.5;
   if(clear(x,z)<.12||lane(x,z)>.72)continue;
   const y=height(x,z);
   if(y<waterY(z)-.26&&x>5)continue;
   tuft(x,y,z,.086+rand()*.20,t.low,choose(rand,[t.light,t.base,ice?0xb9ffff:heat?0xf6814d:0xceed44]));
 }
 for(let i=0;i<47;i++){
   const x=rand()*17-8.5,z=rand()*12-6;
   if(clear(x,z)<.31||lane(x,z)>.43)continue;
   if(rand()<.22&&!ice&&!heat) {
     mushroom(x,z,.22);mushroom(x+.21,z-.12,.13);
   } else flowers(x,z,.28);
 }
 if(!ice&&!heat) {
  for(const [x,z] of [[-5.02,3.74],[-6.26,-.77],[5.3,1.1],[4.22,4.72],[-3.18,5.13]]) {
    mushroom(x,z,.29);mushroom(x-.211,z+.12,.19);mushroom(x+.18,z-.09,.13);
  }
 }
 rock.mesh(parent);forest.mesh(parent,{sway:wind});ground.mesh(parent,{sway:wind,cast:false,double:true});
 blooms.mesh(parent,{cast:false});
 return {boulder,pine};
}


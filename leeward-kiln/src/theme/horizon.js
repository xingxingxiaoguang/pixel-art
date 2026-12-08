import * as THREE from 'three';
import { VIEW_W as W, VIEW_H as H } from '../config.js';
import { M } from './palette.js';

// 屏幕背景只绘制天空。岩层由场景网格参加深度、法线和阴影通道。
function paintSky() {
  const bytes=new Uint8Array(W*H*4);
  const put=(x,y,c)=>{
    const i=((H-1-y)*W+x)*4;
    bytes[i]=c>>16; bytes[i+1]=c>>8; bytes[i+2]=c; bytes[i+3]=255;
  };
  const bands=[0xd78c75,0xe9a07b,0xf0ad80,0xf6bc85,0xf9cd94,0xf9d49d];
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
    let c=bands[Math.max(0,Math.min(bands.length-1,Math.floor((y+5+3*Math.sin(x/91))/15)))];
    const radius=Math.hypot(x-102,y-44);
    if(radius<26) c=0xfce2a5;
    if(radius<23) c=0xffeab5;
    if(radius<23 && (y===51 || y===57) && x>94) c=0xf9d697;
    put(x,y,c);
  }
  for(const [x,y,w] of [[11,21,54],[49,19,32],[128,24,66],[156,22,20],[304,14,62],[375,30,105],[417,28,36],[470,14,49],[55,44,30]]) {
    for(let i=0;i<w;i++) put(x+i,y,0xf8ca99);
    for(let i=0;i<w*.55;i++) put(x+9+i,y+1,0xf6c494);
  }
  const tex=new THREE.DataTexture(bytes,W,H);
  tex.minFilter=tex.magFilter=THREE.NearestFilter; tex.needsUpdate=true;
  return tex;
}

export function desertAir() {
  return {
    uniforms:{tSky:{value:paintSky()}}, uniformsGLSL:'uniform sampler2D tSky;', defines:{},
    functions:`vec3 desert(vec3 c, vec3 pos, float depth, vec4 key, vec2 uv) {
      if(depth >= 1.) return texture2D(tSky,uv).rgb;
      float d=(pos.x+pos.z)*0.35355339;
      float lateral=(pos.x-pos.z)*.70710678;
      if(key.y >= ${M.sandstone}.0) {
        float haze=mix(.04,.38,1.-smoothstep(-127.,-38.,d));
        if(key.y==${M.hazeRock}.0) return mix(c,vec3(.90,.71,.65),.29);
        if(key.y==${M.farShale}.0) return mix(c,vec3(.94,.71,.57),.21);
        return mix(c,vec3(.93,.73,.61),haze);
      }
      if(key.x < .5 && d < -79.) {
        float farMix=1.-smoothstep(-119.,-79.,d);
        float wash=sin(d*.77+sin(lateral*.028)*1.9+sin(lateral*.007+d*.065)*5.);
        vec3 plain=mix(vec3(.891,.654,.468),vec3(.954,.762,.552),farMix);
        if(wash>.70 && sin(lateral*.041+d*.17)>.10) plain+=vec3(.025,.022,.012);
        float mist=.94*(1.-smoothstep(-90.,-33.,d));
        return mix(c,plain,mist);
      }
      float air=.94*(1.-smoothstep(-90.,-33.,d));
      return mix(c,vec3(.895,.665,.475),key.x < .5 ? air : air*.32);
    }`, call:'desert(col,wp,d0,i0,uv)'
  };
}

export const basinSurface = {
  functions:`
    // 切层沿共同走向断续露出；材质采样固定在岩体上。
    float rockHash(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float weathering(vec2 p) {
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(rockHash(i),rockHash(i+vec2(1,0)),f.x),
                 mix(rockHash(i+vec2(0,1)),rockHash(i+vec2(1)),f.x),f.y);
    }
  `,
  finish:`
    float depth=(vWorld.x+vWorld.z)*.35355339;
    float lateral=(vWorld.x-vWorld.z)*.70710678;
    #ifdef GROUND_MAP
      if(depth < -119.+1.7*sin(lateral/43.)+1.6*sin(lateral/67.)) discard;
    #else
      if(idx==${M.sandstone}.0) {
        vec3 normal=normalize(vN);
        float height=vWorld.y*.8660254;
        // 同一道斜置岩层穿过每个转角，岩层面的起伏以世界坐标为准。
        float bed=height-.025*lateral+.018*depth+1.15*sin(lateral*.049+depth*.04);
        float rock=${M.sandstone}.0;
        if(normal.y>.80) rock=${M.caprock}.0;
        if(height<8. && normal.y>.49) rock=${M.scree}.0;
        if(normal.y<.85 && ((bed>8.5 && bed<11.7) || (bed>18. && bed<21.) || (bed>32. && bed<34.2))) rock=${M.rockBed}.0;
        float light=dot(normal,uLightDir);
        float stepLight=light<-.10 ? 2. : light<.22 ? 1.48 : light<.53 ? 1. : light<.76 ? .48 : 0.;
        vec3 rockColor=mix(ramp(rock,floor(stepLight)),ramp(rock,ceil(stepLight)),fract(stepLight));
        col=mix(ramp(rock,4.),rockColor,shadowAt(vWorld)*.92+.08);
      }
      if(idx==${M.caprock}.0 && normalize(vN).y>.85) {
        // 岩冠朝天的大平面反射夕照，层沿在侧光下保持清楚。
        float crossbed=depth+lateral*.20;
        float wear=weathering(vec2(lateral*.043,crossbed*.25))+
                   .24*weathering(vec2(lateral*.16,crossbed*.49));
        float sun=.23+.46*shadowAt(vWorld)+.36*(dot(normalize(vN),uLightDir)-.7);
        if(wear>.77) sun-=.31;
        if(wear<.36) sun+=.09;
        col=mix(ramp(idx,1.),ramp(idx,0.),clamp(sun,0.,1.));
      }
      if(idx==${M.hazeRock}.0 || idx==${M.farShale}.0 || idx==${M.foldedRock}.0) {
        vec3 n=normalize(vN);
        float h=vWorld.y*.8660254;
        float incidence=dot(n,uLightDir);
        // 天光和谷底反照让背向夕阳的山壁仍能读出折面。远岭只留大的明暗关系。
        float illumination=.32+.45*incidence+.31*n.y+.12*n.z;
        float value=clamp(illumination-.17*(1.-shadowAt(vWorld)),.02,.99);
        float geologicalDip=h-.032*lateral+.07*depth+1.9*sin(lateral*.043+depth*.05);
        float incision=weathering(vec2(lateral*.079,depth*.081));
        if(idx==${M.foldedRock}.0) {
          float stratum=mod(geologicalDip+1.3*incision,15.5);
          if(stratum<1.6 && n.y<.85 && incision>.29) value-=.15;
          if(stratum>12.5 && n.y<.86 && incision<.67) value+=.12;
          if(n.y>.62 && h<24.) value+=.14;
        }
        float tier=clamp(floor(value*9.+.5)/9.,0.,1.);
        col=tier<.5 ? mix(ramp(idx,2.),ramp(idx,1.),2.*tier)
                    : mix(ramp(idx,1.),ramp(idx,0.),2.*tier-1.);
        col+=vec3(-.018,-.006,.019)*(1.-tier);
        if(idx==${M.foldedRock}.0) {
          // 山麓的尘积带沿谷地延展，岩脊到平沙之间有一段颜色过渡。
          float dust=(1.-smoothstep(1.,17.,h))*smoothstep(.18,.82,n.y);
          col=mix(col,vec3(.86,.64,.47),dust*.65);
        }
      }
      if(idx==${M.sandstone}.0 && normalize(vN).y<.81) {
        float grain=weathering(vec2(lateral*.057,depth*.072));
        float bedding=vWorld.y*.8660254-.035*lateral+.013*depth+grain*1.2;
        float part=mod(bedding,10.5);
        if(part<1.4 && grain>.30) col=mix(col,ramp(${M.rockBed}.0,2.),.27);
        if(part>8.4 && grain<.72) col=mix(col,ramp(${M.caprock}.0,.0),.21);
      }
    #endif
  `
};

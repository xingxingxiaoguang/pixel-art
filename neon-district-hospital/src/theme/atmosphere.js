import { G, V } from '../config.js';
import { M } from './palette.js';

export function nightSurface() {
  return {
    shade: `vec3 n = normalize(vN);
      float ndl = dot(n, uLightDir);
      tone = ndl < -.05 ? 1. : ndl > .70 ? 0. : .5;
      float s = shadowAt(vWorld + n * .38);
      col = mix(ramp(idx, 4.), ramp(idx, tone*2.), .32+.68*s);
      tone = mix(1., tone, s);`,
  };
}

export function wetNight() {
  return {
    uniformsGLSL: '',
    functions: /* glsl */`
float hashNight(vec2 p) {
  vec3 v=fract(vec3(p.xyx)*.1031); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z);
}
vec3 lamp(vec3 col, vec3 q, vec3 norm, vec3 at, vec3 tint, float radius, float intensity) {
  vec3 ray=at-q;
  float w=length(ray);
  float r=max(0., 1.-w/radius);
  float t=r*r*(.36+.64*max(0.,dot(norm,ray/max(w,.01))));
  return col + tint * (intensity*t);
}
vec3 halo(vec2 uv) {
  vec3 bloom=vec3(0.);
  for (int j=0; j<12; j++){
    float a=6.2831853*float(j/2)/6. + (j%2==0 ? 0. : .51);
    float distancePx=j%2==0 ? 1.45 : 3.65;
    vec2 p=uv+vec2(cos(a),sin(a))*distancePx/uRes;
    vec3 c=texture2D(tColor,p).rgb;
    float f=idAt(p).w;
    float strength=smoothstep(.50,.96,max(max(c.r,c.g),c.b));
    if(f>=4.) bloom += c*strength*(j%2==0 ? .071 : .032);
  }
  return bloom;
}
vec3 wetReflections(vec3 col, vec3 q, vec2 px, float material, float t) {
  // Reflect a virtual strip at -y; projecting along this 2:1 camera lands at (x+y,z+y).
  float runoff = hashNight(vec2(floor(px.x/4.),floor(px.y)));
  float breakup = hashNight(vec2(floor(px.x/10.),floor(px.y*.5)));
  float wet = material == ${M.water}. ? 1. : material == ${M.asphaltWet}. ? .76 : .32;
  float sheen = (.22+.78*step(.38,runoff))*(.36+.64*breakup)*wet;
  float wiggle=(runoff-.5)*7.;
  float rose=(1.-smoothstep(0.,16.,abs(q.z-84.7+wiggle))) * step(46.,q.x) * (1.-smoothstep(106.,119.,q.x));
  float ice=(1.-smoothstep(0.,11.,abs(q.z-67.+wiggle))) * step(-27.,q.x) * (1.-smoothstep(24.,38.,q.x));
  float medic=(1.-smoothstep(0.,13.,abs(q.x-77.+wiggle))) *
    (1.-smoothstep(0.,16.,abs(q.z-104.)));
  float lampPool=(1.-smoothstep(0.,14.,abs(q.x+32.+wiggle))) *
    (1.-smoothstep(0.,16.,abs(q.z-86.)));
  float triage=.68+.32*pow(max(0., cos(t*6.2831853/2.)),12.);
  col+=sheen*(rose*vec3(.56,.115,.32)+ice*vec3(.11,.43,.48)+
    lampPool*vec3(.10,.26,.33)+medic*triage*vec3(.34,.12,.27));
  return col;
}
vec3 night(vec3 col, vec3 wp, vec3 n, float depth, vec4 key, vec2 uv) {
  vec2 px=floor(uv*uRes);
  float t=mod(uTime,8.);
  vec3 q=wp/vec3(${G.toFixed(8)},${V.toFixed(8)},${G.toFixed(8)});
  float skyGrain=hashNight(floor(px/vec2(4.,2.)));
  if(depth >= 1.) {
    col=mix(vec3(.24,.165,.28),vec3(.097,.091,.182),smoothstep(.05,1.,uv.y));
    col += (.007 + .012*sin(uv.y*18.+uv.x*2.1))*step(.60,skyGrain);
  } else {
    float fog=smoothstep(116.,341.,-q.x-q.z);
    float distant=clamp(-q.z*.0014+.04,0.,.28)*fog;
    col=mix(col,vec3(.335,.256,.398),fog*.44+distant);
    float n0=max(abs(n.x),abs(n.z));
    if(n0>.50 && q.y>1.5 && key.w<4. && key.y!=${M.glass}. && key.y!=${M.glassWet}.) {
      vec2 st=vec2(floor((q.x-q.z)*.65),floor(q.y*.09));
      col *= mix(.93,1.015,hashNight(st));
    }
    if (key.x==0. && q.y < .5) col=wetReflections(col,q,px,key.y,t);
    col=lamp(col,q,n,vec3(-25.,11.,48.),vec3(.22,.86,1.),35.,.42);
    col=lamp(col,q,n,vec3(35.,15.,59.),vec3(1.,.12,.38),36.,.54);
    col=lamp(col,q,n,vec3(65.,14.,62.),vec3(1.,.19,.39),32.,.61);
    col=lamp(col,q,n,vec3(79.,16.,29.),vec3(1.,.26,.47),22.,.26);
    col=lamp(col,q,n,vec3(-79.,29.,12.),vec3(.19,.73,1.),26.,.44);
    col=lamp(col,q,n,vec3(95.,74.,-33.),vec3(.12,.66,1.),21.,.41);
    col=lamp(col,q,n,vec3(76.,7.,82.),vec3(.61,.85,1.),23.,.33);
    col=lamp(col,q,n,vec3(-38.,5.,114.),vec3(1.,.66,.32),22.,.26);
    col=lamp(col,q,n,vec3(-87.,13.,126.),vec3(.14,.47,1.),25.,.26);
    if(key.w>=4. && key.y==${M.rose}. && q.y>20.6 && q.y<23. && q.z>76.5 && q.x<60. && q.x>54.)
      col *= .66+.34*pow(max(0.,cos(t*6.2831853/2.)),8.);
  }
  col+=halo(uv);

  // Sparse 1 px streaks, moving in eight-second periodic screen-space cells.
  vec2 p=vec2(px.x+floor(px.y*.37),px.y);
  float layer=floor(t*15.);
  vec2 r=vec2(p.x, p.y+layer*5.);
  vec2 cell=vec2(floor(r.x/13.),mod(floor(r.y/30.),20.));
  float a=hashNight(cell+7.1), b=hashNight(cell+16.7);
  float streak=step(.77,a)*float(mod(r.x,13.)==floor(b*13.))
    *step(0.,mod(r.y,30.)-floor(a*20.))*step(mod(r.y,30.)-floor(a*20.),2.+b*3.);
  col=mix(col,vec3(.62,.66,.84),streak*(.23+.11*b));

  vec2 center=abs(uv-.5)*vec2(1.55,1.19);
  return clamp(col*(1.-.29*smoothstep(.38,1.,length(center))),0.,1.);
}`,
    call: 'night(col, wp, n0, d0, i0, uv)',
  };
}

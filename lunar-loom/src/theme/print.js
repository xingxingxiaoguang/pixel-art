import { M } from './palette.js';
export const printSurface={
 shade:`vec3 n=normalize(vN);
 float incident=dot(n,uLightDir);
 tone=incident<-.09?1.:(incident<.35?.5:0.);
 float sun=incident>.04?shadowAt(vWorld+n*.95):1.;
 col=mix(ramp(idx,4.),ramp(idx,tone*2.),sun);`,
 finish:`if(idx<=${M.farrock.toFixed(1)}) {
  vec2 q=floor(vWorld.xz/1.41421356);
  float u=q.x-q.y, v=(q.x+q.y)*.5;
  float vein=v+.09*u+3.2*sin(.071*u+.04*v)+4.*sin(.021*u-.08*v);
  float band=fract(vein*.036 + .1*sin(vWorld.y*.22));
  if(band>.51 && band<.79) col*=.93;
  if(band>.73 && band<.79 && mod(floor(u+.28*v)+3.*floor(v/3.),11.)<4.) col*=.94;
  float lobe=sin(.038*u+.041*v)+sin(.074*u-.03*v);
  if(lobe>1.05 && mod(vein,7.)<1.2) col=mix(col,ramp(idx,1.),.15);
 } else if(idx>=${M.steel.toFixed(1)} && idx<=${M.rubber.toFixed(1)}) {
  float seam=sin(.077*vWorld.x+.11*vWorld.y)+.6*sin(.036*vWorld.z-.065*vWorld.x)+.50*sin(.118*vWorld.z);
  if(seam>1.30 && vN.y>.13) col=mix(col,ramp(${M.dust.toFixed(1)},tone*2.),.29);
 }`
};

// Project drafted silhouettes onto parallel relief planes. Each polygon remains
// vector geometry in world space; all views resolve on the same native grid.
import { ShapeUtils, Vector2 } from 'three';
import { SCREEN_R, SCREEN_U, CAM_DIR } from '../config.js';
import { M } from '../theme/palette.js';

export class Plate {
  constructor(kit, position=[0,0], scale=1, angle=0, mist='', depth={z:-220}) {
    Object.assign(this,{kit,position,scale,angle,mist,depth});
  }
  at(x,y) {
    const c=Math.cos(this.angle),s=Math.sin(this.angle);
    return [this.position[0]+this.scale*(x*c-y*s),this.position[1]+this.scale*(x*s+y*c)];
  }
  sub(x,y,s=1,angle=0,mist=this.mist) {
    return new Plate(this.kit,this.at(x,y),this.scale*s,this.angle+angle,mist,this.depth);
  }
  poly(color,points) {
    const pts=points.map(([x,y])=>this.at(x,y));
    if(pts.length<3) return;
    const z=this.depth.z+=.022;
    const projected=pts.map(([x,y])=>SCREEN_R.map((r,i)=>r*(x-256)-SCREEN_U[i]*(y-144)+CAM_DIR[i]*z));
    this.kit.m(M[this.mist+color]);
    const triangles=pts.length===3?[[0,1,2]]:ShapeUtils.triangulateShape(pts.map(p=>new Vector2(...p)),[]);
    for(const [a,b,c] of triangles) {
      const ccw=(pts[b][0]-pts[a][0])*(pts[c][1]-pts[a][1])-(pts[b][1]-pts[a][1])*(pts[c][0]-pts[a][0]);
      this.kit.tri(projected[a],projected[ccw<0?b:c],projected[ccw<0?c:b]);
    }
  }
  rect(c,x,y,w,h) {this.poly(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);}
  line(c,x,y,X,Y,w=1) {
    const l=Math.hypot(X-x,Y-y)||1,dx=-(Y-y)*w/2/l,dy=(X-x)*w/2/l;
    this.poly(c,[[x+dx,y+dy],[X+dx,Y+dy],[X-dx,Y-dy],[x-dx,y-dy]]);
  }
  path(c,points,w=1) { for(let i=1;i<points.length;i++)this.line(c,...points[i-1],...points[i],w); }
  oval(c,x,y,rx,ry,n=44) {
    this.poly(c,Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n)]));
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/core/kit.js';
import { createBedHeight, drawHeightField, drawRockLedge } from '../src/core/cliffs.js';

const concave = [[0,0],[4,0],[4,1],[1,1],[1,4],[0,4]];
const kit = () => new Kit().setScale(1,1,1);

test('both windings of a concave bed preserve the notch, boundary and layer contributions', () => {
  for (const edge of [concave, [...concave].reverse()]) {
    const heightAt = createBedHeight([{edge,rise:2}, {edge,rise:5}],
      (bed,d,scale) => (d > 0 ? bed.rise*scale : 0));
    assert.equal(heightAt(.5,3,2),14);
    assert.equal(heightAt(3,3,2),0);
    assert.equal(heightAt(4,1,2),0);
  }
});

test('a partial final grid cell reaches its boundary and picks the lower height difference', () => {
  const mesh = kit();
  drawHeightField(mesh, {heightAt:(u,v) => u*v, bounds:[0,3,0,2], step:2});
  assert.equal(mesh.pos.length/9,4);
  assert.deepEqual(mesh.pos.slice(0,9),[0,0,0, 0,0,2, 2,0,0]);
  assert.ok(mesh.pos.some((x,i) => i%3===0 && x===3 && mesh.pos[i+1]===6 && mesh.pos[i+2]===2));
  assert.ok(mesh.nor.filter((_,i) => i%3===1).every(y => y>0));
  assert.throws(() => drawHeightField(mesh,{heightAt:()=>0,bounds:[0,3,0,2],step:0}),RangeError);
});

test('concave cap keeps its cutout; feet follow the supplied surface at every corner', () => {
  for (const edge of [concave, [...concave].reverse()]) {
    const mesh=kit(), walls=[];
    drawRockLedge(mesh, {
      at:[10,20,8], outline:edge.map(([u,v])=>[u,v,0]),
      profile:{footScale:1, minDepth:3, embed:.25, undercut:{scale:1,drop:2}, lip:{scale:1,drop:1}},
      materials:{wall:3,bed:4,cap:5}, heightAt:(u)=>.1*u,
      decorateWall:(_,wall)=>walls.push(wall)
    });
    assert.equal(walls.length,edge.length);
    for(const {footA} of walls) assert.equal(footA[1],footA[0]*.1-.25);
    // 核对顶面各三角形面积之和、法线，以及凹口内的一点没有被填上。
    let area=0;
    for(let i=0;i<mesh.pos.length;i+=9) {
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=mesh.pos.slice(i,i+9);
      if (ay!==8 || by!==8 || cy!==8) continue;
      assert.ok(mesh.nor[i+1]>0);
      const twice=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
      area+=Math.abs(twice)/2;
      const cross=(x,z,X,Z)=>(X-x)*(23-z)-(Z-z)*(13-x);
      const signs=[cross(ax,az,bx,bz),cross(bx,bz,cx,cz),cross(cx,cz,ax,az)];
      assert.ok(signs.some(v=>v<0) && signs.some(v=>v>0));
    }
    assert.equal(area,7);
  }
});

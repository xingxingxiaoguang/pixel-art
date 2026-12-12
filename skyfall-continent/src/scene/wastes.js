// Extended level-design kit for routes near the basin.
export function duneTile(p){
  p.poly('clay',[[-25,-4],[-3,-17],[25,-4],[3,9]]);
  p.poly('sunlit',[[-25,-4],[-3,-17],[25,-4],[3,6]]);
  p.poly('sand',[[-19,-4],[-9,-9],[0,-10],[5,-9],[15,-6],[3,-7],[-1,-9],[-6,-8]]);
  p.line('cream',-13,-4,-5,-7,1.2);
}
export function plant(p) {
  p.oval('clay',3,0,13,2.2);
  p.poly('umber',[[-3,0],[-5,-9],[-11,-14],[-7,-13],[-4,-10],[-5,-16],[-10,-22],[-7,-21],[-2,-15],[0,-11],[5,-16],[9,-17],[8,-15],[4,-13],[1,-7],[2,0]]);
  for(const [x,y,r] of [[-10,-18,4],[-5,-23,4],[9,-18,5],[-2,-15,4]]) {
    p.poly('grass',[[x-r,y],[x-1,y-2],[x+r+2,y-2],[x+r,y],[x+1,y+1]]);
    p.line('moss',x-2,y-2,x+3,y-3,1.3);
  }
}
export function tufts(p) {
  for(const [x,y,a] of [[-7,1,2],[-4,0,4],[0,0,6],[3,-1,4],[6,1,3]]){
    p.poly('grass',[[x,y],[x-a,y-a-2],[x-1,y-a],[x,y-a-3],[x+1,y]]);
    p.line('moss',x,y-1,x-a-1,y-a-4,1);
  }
}
export function rover(p) {
  p.oval('clay',4,0,17,3);
  p.oval('hull',-7,-1,4,4,10);p.oval('hull',8,-2,4,4,10);
  p.oval('alloy',-7,-1,2,2,10);p.oval('alloy',8,-2,2,2,10);
  p.poly('green',[[-14,-9],[-8,-14],[0,-15],[6,-9],[13,-9],[15,-4],[9,-3],[-10,-3]]);
  p.poly('deep',[[-11,-9],[-7,-13],[-2,-13],[0,-9]]);
  p.line('chalk',-1,-15,5,-10,1.7);p.rect('copper',5,-12,8,4);p.rect('alarm',-14,-7,3,2);
  p.line('deep',7,-12,7,-21,1);p.line('alarm',7,-21,3,-21,1);
}
export function vane(p) {
  p.line('hull',0,0,0,-21,2);
  p.poly('alarm',[[0,-21],[-5,-19],[-15,-21],[-11,-18],[-5,-17],[0,-18]]);
  p.line('cream',-3,-20,-6,-20,1.4);p.line('iron',0,-7,5,0,1.3);
}

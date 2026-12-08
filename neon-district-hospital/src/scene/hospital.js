import { mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { face, type, cross, E, NL } from './marks.js';

function wards(k, axis, at, start, bays, base, levels, seed) {
  const rand = mulberry32(seed);
  for (let i=0; i<levels; i++) {
    const y = base+i*12;
    k.f(NL);
    face(k, axis, at, start-1, start+bays*10-1, y+.5, y+10, M.frame);
    for (let j=0; j<bays; j++) {
      const a = start+j*10;
      const r = rand();
      const lit = r > .53, warm = r > .85;
      face(k, axis, at, a, a+8, y+2, y+9, lit ? M.glassWet : M.glass, .19);
      if (lit) {
        k.f(E);
        const color = warm ? M.apricot : r > .70 ? M.glassIce : M.glassGlow;
        face(k, axis, at, a+1, a+7, y+3, y+8, color, .24);
        face(k, axis, at, a+1, a+7, y+7, y+8, warm ? M.cream : M.curtain, .27);
        if (r > .72) face(k, axis, at, a+1, a+3, y+3, y+6, warm ? M.apricotDim : M.glassGlow, .27);
      }
      k.f(NL);
      face(k, axis, at, a+4, a+5, y+2, y+9, M.frame, .31);
      if (!lit && r>.27) face(k, axis, at, a+1, a+4, y+7, y+8.5, M.glassWet, .32);
      face(k, axis, at, a-1, a+9, y+1, y+2, M.metal, .36);
    }
    k.f(0);
  }
}

function vent(k, x, z, y, w=11, d=7) {
  k.box(x, z, w, d, y, 5, M.metal);
  k.f(NL).box(x-.5, z-.5, w+1, d+1, y+5, 1, M.zinc);
  // Keep each slot wide enough to read at the native pixel scale.
  const slots = d >= 12 ? 3 : 2;
  const inset = 1.25, slotDepth = 2.25;
  const spacing = (d - 2*inset - slotDepth) / (slots - 1);
  for (let i = 0; i < slots; i++) {
    k.flat(x+1.25, z+inset+i*spacing, w-2.5, slotDepth, y+6, M.metal);
  }
  k.f(0);
}
function roofEdge(k,x,z,w,d,y,c=M.metal) {
  k.box(x,z,w,1.6,y,2,c).box(x+w-1.6,z,1.6,d,y,2,c)
    .box(x,z+d-1.6,w,1.6,y,2,c).box(x,z,1.6,d,y,2,c);
}
function tower(k) {
  k.tag('tower').group(() => {
    // Ward cantilever on an offset three-storey diagnostics podium.
    k.box(-42,-53,90,65,21,104,M.concrete)
      .box(-44,-55,94,69,123,4,M.wardWhite);
    // Continuous coping and a broad roof surface keep the rim readable at 2:1.
    k.f(NL).box(-43,-54,92,67,127,1,M.zinc)
      .flat(-40,-51,86,61,128,M.metal).f(0);
    k.box(-46,-30,7,45,25,95,M.plinth)
      .box(-46,-31,8,46,118,3,M.zinc);
    for(const x of [-39,-14,9,44]) {
      k.box(x,12,2.2,2.8,31,90,M.metal);
      k.f(NL).box(x,14.8,.85,.6,39,75,M.zinc).f(0);
    }
    wards(k,'z',12,-36,4,35,7,84);
    wards(k,'z',12,14,3,35,5,98);
    wards(k,'x',48,-7,6,35,7,43);
    for (let y=34;y<=118;y+=12) {
      k.f(NL).box(47.8,-51,1.9,63,y,1,M.metal).f(0);
    }
    // Tall external lift: transparent-looking blue panes, diagonal reflected mullions.
    k.box(-16,12,21,8,24,96,M.frame)
      .box(-17,11,23,10,119,3,M.zinc)
      .box(-15.5,19.6,20,1.3,30,85,M.glassWet);
    for(let y=36;y<113;y+=9) {
      k.f(NL).wallZ(21,-14,2,y,y+6,M.glass).wallZ(21,-13,-8,y+4,y+6,M.glassWet);
      k.f(E).wallZ(21,-11,-9,y+2,y+4,M.glassGlow);
    }
    k.f(NL).box(-6,21,1,1,30,85,M.dark).f(E)
      .box(-15,21,.95,1,31,84,M.cyanDim)
      .box(3,21,.9,1,31,84,M.cyan);
    // Frostered glass lift car and an offset reflection inside the shaft.
    k.f(E).wallZ(21,-12,1,61,66,M.glassIce,1,.19)
      .wallZ(21,-12,1,65,66,M.ice,1,.26);
    k.f(0);
    // Medical cross over its own facade panel; front face is the major recognition point.
    k.box(14,12,29,2,94,26,M.frame).box(16,14,24,1.2,96,22,M.dark);
    cross(k,'z',15.2,20,99,17,M.ice);
    k.f(E).wallZ(15.2,17,39,96.9,97.8,M.cyanDim);
    k.f(NL).wallZ(14,15,42,119,120,M.zinc).f(0);
    // Exterior service lighting follows the building edge, in two interrupted tracks.
    k.box(48,9,4,5,20,102,M.plinth).f(E)
      .box(50.4,13.8,1.2,1,23,42,M.rose)
      .box(50.4,13.8,1.2,1,69,48,M.rose)
      .box(52,9.7,.8,1.1,29,82,M.roseDim)
      .box(-45,13,1.4,1.5,39,67,M.cyanDim).f(0);
    k.box(48,-42,2,32,92,25,M.dark);
    type(k,'x',50,16,99,'07',2.6,M.lavender);
    for (const z of [-47,-44,-41]) k.f(E).wallX(49,z,z+1.25,101,102.4,M.roseDim);
    k.f(0);
  });
  k.tag('tower').group(() => {
    k.box(-34,-43,34,21,128,12,M.plinth).box(-36,-45,38,25,140,2,M.metal);
    k.box(-31,-23,24,3,130,4,M.dark);
    k.f(E).wallZ(-20,-30,-9,130.5,132.5,M.tealRail).f(0);
    for (const x of [-35,-20,-5]) vent(k,x,-9,128,9,8);
    vent(k,13,-38,128,22,13);
    // Two joined rectangular sections form the low-profile conduit.
    k.f(NL).box(-33,-17.25,63.25,2.5,128,1,M.tealFrame)
      .box(27.75,-14.75,2.5,19.75,128,1,M.tealFrame).f(0);
    k.cyl(34,-40,2,128,3,6,M.metal).cyl(34,-40,1,131,21,6,M.zinc)
      .cylX(28,40,145,-40,.6,6,M.metal).cylZ(-46,-34,34,148,.6,6,M.metal);
    k.box(-36,-45,3,3,142,3,M.dark);
    k.f(E).box(33.1,-40.9,1.8,1.8,151,2,M.rose)
      .box(-36,-45,3,3,145,1.3,M.rose).f(0);
  });
}

function podium(k) {
  k.tag('tower').group(() => {
    k.box(-67,-72,152,117,0,3,M.plinth).box(-65,-70,148,112,3,23,M.concrete);
    k.box(-68,-72,153,116,25,3.6,M.wardWhite);
    roofEdge(k,-68,-72,153,116,28.6,M.metal);
    k.box(-60,16,72,26,27,9,M.plinth).box(-62,14,77,31,35,3,M.wardWhite);
    k.f(NL).box(-62,44,77,1.4,32,1.5,M.metal);
    k.f(E).box(-61,45,75,1,35,1.4,M.cyanDim).f(0);
    // Roof membrane strips and a thin skylight mark the lower passenger wing.
    k.f(NL).flat(-60,28,71,14,38,M.metal,.08)
      .flat(-60,27,71,1,38,M.zinc,.12);
    for(let x=-59;x<10;x+=12) k.flat(x,29,1,12,38,M.frame,.13);
    k.f(0).tbox(-48,20,42,9,38,2,.7,1.1,M.tealFrame);
    k.f(E).flat(-46,22,38,5,40,M.glassGlow,.1);
    k.f(NL);
    for(let x=-46;x<-8;x+=5) k.flat(x,22,1,5,40,M.frame,.15);
    k.f(0);
    for(let x=-57;x<12;x+=8) {
      k.box(x,42,6.2,1.2,7,20,M.frame);
      k.f(E).wallZ(43.2,x+.75,x+5.2,10,25,x<-35? M.glassGlow:M.glassIce);
      k.f(NL).wallZ(43.2,x+2.1,x+2.7,10,25,M.glassDeep,1,.18).f(0);
    }
    k.box(-39,41,30,5,2,21,M.dark);
    for(const [x,m] of [[-37,M.glassIce],[-30,M.cyanDim],[-23,M.glassIce],[-16,M.glassGlow]]) {
      k.f(E).wallZ(46,x,x+5,4,20,m);
    }
    k.f(0);
    k.box(-42,39,36,11,22,2,M.metal)
      .box(-42,49.5,36,1.3,19,3,M.frame);
    k.f(E).box(-41,51,34,1,20,1,M.ice).f(0);
    // Sign lettering and rails are on the wall, so they share depth with the architecture.
    k.box(-55,43.6,61,1.4,26,8,M.dark);
    type(k,'z',45.02,-50,27.3,'HOSPITAL',1.33,M.ice);
    cross(k,'z',45.02,-11,27.4,5.4,M.cyan);
    k.box(-43,45,39,7,0,1.5,M.zinc).box(-40,45,33,4,1.5,1.3,M.metal);
    for(const x of [-44,-4]) k.box(x,49,1.5,1.5,1.1,8,M.zinc);
  });

  k.tag('tower').group(() => {
    // Acute care wing: canopy extends beyond the ambulance to guide arrivals out of the rain.
    k.box(18,9,66,35,27,9,M.plinth).box(16,9,70,37,36,2,M.zinc);
    k.box(23,33,61,11,3,23,M.roseDark);
    for(let x=29;x<78;x+=11) {
      k.box(x,44,9,1.2,5,15,M.frame);
      k.f(E).wallZ(45.2,x+1,x+8,7,18,x>=62 ? M.apricot : M.glassIce);
      k.f(NL).wallZ(45.2,x+4.6,x+5.6,7,18,M.frame,1,.20).f(0);
    }
    for(const x of [25,78]) k.box(x,57,3.5,3.5,1,22,M.plinth)
      .f(E).wallZ(60.5,x+.7,x+2.7,4,10,M.roseDim).f(0);
    k.box(22,40,63,22,20,2,M.roseDark)
      .box(21,40,65,23,22,3,M.zinc).box(21,62,65,2,20,5,M.signFace);
    k.f(E).box(21,63.9,65,1,24,1.15,M.rose)
      .box(21,63.9,65,1,19,1.1,M.roseDim)
      .box(84.9,40,1.2,23,24,1.15,M.rose).f(0);
    type(k,'z',64.9,25,20.25,'EMERGENCY',1.27,M.roseWhite);
    type(k,'z',64.9,75,20.25,'24',1.08,M.apricot);
    k.f(NL).flat(25,42,58,18,25,M.roseDark).f(0);
    for (const x of [26,40,54,68]) k.f(E).flat(x,56,9,3,25.03,M.roseDim);
    for (const x of [23,81]) k.f(E).flat(x,41,2,19,25,M.rose);
    k.f(0);
    vent(k,25,18,38,15,9);
    vent(k,48,15,38,14,10);
    k.box(70,16,9,10,38,8,M.plinth).box(69,15,11,12,46,2,M.metal);
    k.f(NL);
    for(let y=7;y<20;y+=3) k.wallX(83,-4,20,y,y+1.2,M.dark);
    k.f(0);
    k.box(84,-1,2,30,1,20,M.frame);
    type(k,'x',86,-25,12,'ER >',1.28,M.cyan);
    for(let z=2;z<25;z+=3) k.f(NL).wallX(86,z,z+1.6,4,7,M.tealRail);
    k.f(0);
  });
}

function airDeck(k) {
  k.tag('tower').group(() => {
    k.box(53,-71,43,58,27,39,M.plinth)
      .box(51,-73,48,63,66,3,M.wardWhite)
      .box(52,-72,46,60,69,1.2,M.metal);
    wards(k,'x',96,15,5,37,2,101);
    wards(k,'z',-13,55,4,36,2,62);
    k.box(87,-16,8,4,44,18,M.frame);
    k.f(E).box(97,-12,1,1,51,13,M.cyanDim).f(0);
    roofEdge(k,52,-72,46,60,70.2,M.concrete);
    k.box(58,-65,34,47,70.2,1,M.dark);
    k.f(E);
    for(const x of [60,89]) {
      k.flat(x,-61,1.4,37,71.2,M.tealRail);
      k.flat(x,-60,2.5,4,71.2,M.cyan).flat(x,-27,2.5,4,71.2,M.cyan);
    }
    k.flat(61,-62,28,1.05,71.2,M.tealRail).flat(61,-24,28,1.05,71.2,M.tealRail);
    k.flat(69,-52,2.6,14,71.2,M.glassIce).flat(79,-52,2.6,14,71.2,M.glassIce)
      .flat(70,-46,11,2.4,71.23,M.glassIce);
    k.f(0);
    for(const [x,z] of [[54,-69],[95,-69],[95,-16],[54,-16]]) {
      k.box(x,z,2,2,71,2,M.frame).f(E).box(x,z,2,2,73,1.1,M.cyan).f(0);
    }
  });
  k.tag('street').group(() => {
    // Air ambulance waiting at the edge, on two broad skids.
    const x=69, z=-58, y=72;
    k.box(x,z,20,2,y,1,M.frame).box(x,z+12,20,2,y,1,M.frame)
      .box(x+3,z+1,1.6,12,y+1,2.6,M.zinc).box(x+15,z+1,1.6,12,y+1,2.6,M.zinc)
      .tbox(x,z+2,21,10,y+3,5,2,1,M.wardWhite)
      .tbox(x+3,z+2,16,10,y+7,5,2,1,M.glassWet)
      .box(x-8,z+6,10,2,y+6,2.8,M.wardWhite)
      .box(x-8,z+6,2,2,y+7,5,M.roseDark);
    k.f(E).wallZ(z+12,x+2,x+13,y+4,y+5,M.rose)
      .box(x+19,z+9,1,1,y+7,1,M.ice).f(0);
    k.tbox(x+15,z+3,8,8,y+4.4,4,1.7,1.2,M.wardWhite)
      .shed(x+15,z+3,7.8,8,y+8.2,3.4,.1,.1,3.4,M.glassIce);
    k.f(NL).wallZ(z+12,x+14,x+15,y+5,y+10,M.frame)
      .wallX(x-6,z+5,z+8,y+7,y+11.5,M.zinc);
    k.f(E).box(x-8,z+6,2,2,y+11,1.1,M.rose).f(0);
    k.cyl(x+10,z+7,.8,y+12,4,6,M.zinc);
    k.f(NL).box(x-10,z+6.25,41,1.5,y+16,.75,M.zinc)
      .box(x+9.3,z-5,1.35,24,y+16,.75,M.zinc).f(0);
  });
}

export function hospital(k) {
  podium(k);
  tower(k);
  airDeck(k);
}

import { createWorld } from '../core/world.js';
import { Kit } from '../core/kit.js';
import { ART } from '../config.js';
import { resolveChoices } from './choices.js';
import { M, palette } from '../theme/palette.js';
import { makeMaterials } from '../theme/materials.js';
import { lightHarbour } from '../theme/lighting.js';
import { coastalSurface, lampSpill } from '../theme/coastal-light.js';
import { buildShore, plantBank, pine, shore, paintGround, quayZ } from './terrain.js';
import { buildLoft, beacon, workLamp } from './buildings.js';
import { addWinch } from './winch.js';
import { paving, shoreFurniture, dryingRack } from './quay.js';
import { harbourWeather } from './weather.js';
import { cutter, pier, dockhand } from './props.js';
import { slipway, derrick, powerLine, eastBerth, gaffCutter } from './boatyard.js';
import { tideStation, reef } from './tide-station.js';
import { sailLine, launchRails, handcart } from './ropewalk.js';
import { sparShed, cuttingFloor, waterTank } from './spar-shed.js';
import { clothShop } from './cloth-shop.js';

export async function buildWorld() {
  const choices = resolveChoices(ART.choices);
  const specimens = [
    {id:'beacon',name:'灯塔',draw:k=>beacon(k,0,0,0)},
    {id:'dockhand',name:'码头工人',draw:k=>dockhand(k,0,0,0)},
  ];
  const selected = specimens.find(a=>a.id===new URLSearchParams(location.search).get('asset'));
  if (selected) {
    const single = createWorld({palette,surface:coastalSurface()});
    single.assetId = selected.id;
    const k = new Kit();
    selected.draw(k);
    single.addMesh(k).name = selected.name;
    return single;
  }
  const world = createWorld({ palette, surface: coastalSurface(), paintGround, groundArea: ART.ground });
  world.outline = choices.outline === 'group' ? ART.outline
    : { enabled: choices.outline === 'material', groundContact: ART.outline?.groundContact };
  world.assets = specimens.map(({id,name})=>({id,name}));
  world.atmosphere = lampSpill(workLamp);
  lightHarbour(world);
  world.bounds = [-200, -10, -132, 186, 83, 155];
  const land = new Kit();
  buildShore(land);
  world.addMesh(land, false).name = '岸线';

  const k = new Kit(),
    materials = makeMaterials();
  k.tag('loft');
  buildLoft(world, k, materials);
  if (choices.paving === 'uv') {
    const { x0, z0, y, size, depth } = ART.ground;
    paving(world, materials.stone, x0, z0, y, size, depth);
  }
  k.tag('slip').group(() => launchRails(k));
  k.tag('slip').group(() => slipway(k));
  k.tag('rig').group(() => k.part({id:'rig.line', name:'晾帆索', role:'索具'}, () => sailLine(k)));
  k.group(() => k.part({id:'yard.cart', name:'作业坪手车', role:'车辆'}, () => handcart(k, -36, -20)));
  k.tag('rig').group(() => k.part({id:'rig.derrick', name:'西吊架', role:'设备'}, () => derrick(k)));
  k.tag('rig').group(() => powerLine(k));
  k.tag('loft').group(() => sparShed(world, k, materials));
  k.tag('loft').group(() => k.part({id:'loft.shop', name:'布行', role:'店面', intent:'原生尺寸保留招牌识别笔'}, () => clothShop(k, -89, -65, 15.2)));
  k.group(() => cuttingFloor(k));
  k.tag('rig').group(() => waterTank(k, -147, -29));
  k.tag('boat').group(() => k.part({id:'fleet.red', name:'外锚红帆', role:'船'}, () => gaffCutter(k, -34, 132)));
  k.tag('boat').group(() => k.part({id:'fleet.east', name:'东泊位', role:'船'}, () => eastBerth(k, quayZ)));
  shoreFurniture(k, quayZ);
  k.group(() => dryingRack(k, 12, -19));
  k.tag('beacon').group(() => k.part({id:'quay.beacon', name:'灯塔', role:'地标', intent:'沿岸识别锚地和作业区'}, () => beacon(k, 48, -37, 15)));
  const farTrees = new Kit();
  farTrees.nextId = 700; // 600 段为独立 UV 模型，远树另占一段 ID。
  for (const [x, z, size] of [
    [-158, -92, 1.25], [-149, -102, .94], [-137, -110, 1.35],
    [-120, -123, .85],
    [-64, -122, .7],
    [-28, -118, 1.1], [-12, -111, 1.23], [1, -117, .9],
    [52, -122, .87], [77, -109, 1.22],
    [90, -101, 1.06], [113, -90, .84], [122, -84, 1.3],
    [116, -43, 1.1], [130, -36, 1.3], [139, -46, .96],
    [-159, -39, 1.05],

    [91, -35, 0.8],
    [97, -28, 0.65],
  ]) {
    const trees = z <= -100 ? farTrees : k;
    trees.group(() => pine(trees, x, z, size));
  }
  world.addMesh(farTrees, true, { uMist: { value: 0.26 } });
  plantBank(k);
  k.tag('beacon').group(() => tideStation(k));
  k.group(() => reef(k));
  k.group(() => k.part({id:'quay.pier', name:'木栈桥', role:'通路'}, () => pier(k, quayZ)));
  k.tag('boat').group(() => cutter(k, -8, quayZ + 43));
  // 矮栏把堆木区和灯塔前的通道分开。
  for (let n = 0; n < 3; n++)
    k.cylX(-45, -31, 16.7 + (n % 2) * 2, -10 + Math.floor(n / 2) * 3, 1.5, 7, M.timber);
  k.railing(
    [
      [9, -26, 15],
      [31, -26, 15],
      [39, -30, 15],
    ],
    { h: 5, step: 8, m: M.timber, rails: [0.85] }
  );
  k.group(() => dockhand(k, 28, quayZ + 27, 8, 1.1));
  k.group(() => dockhand(k, -70, -14, 15.2));
  k.group(() => dockhand(k, 34, -57, 15.2, .95));
  k.group(() => dockhand(k, 62, quayZ + 38, 8.3, .85));
  k.group(() => dockhand(k, -16, -7, shore.heightAt(-16, -7)));
  // 船台侧同一源绞盘按实际工位放大，底脚落到石墩上。
  k.group(() => k.box(-68, -26, 16, 10, 15.2, 2.2, M.gravel));
  world.addMesh(k);
  world.groups = { ...k.groupNames, 600: 'loft', 601: 'loft', 602: 'loft', 604: 'loft', 608: 'loft' };
  await addWinch(world, [27.5, 8, quayZ + 20], 3.8, 603);
  await addWinch(world, [-60, 17.4, -21], 6.2, 605);
  world.updaters = [harbourWeather(world)];
  return world;
}

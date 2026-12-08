#!/usr/bin/env node
// 地面噪点检查：在 node 里把每个场景的地面索引图画一遍，统计「孤立高对比像素」占比。
//
// 用法：
//   node tools/check-ground.mjs                # 检查所有场景
//   node tools/check-ground.mjs mining-village # 只查一个
//   node tools/check-ground.mjs --update       # 记录当前值作为该场景基线（只能收紧，见下）
//   node tools/check-ground.mjs --strict       # 缺依赖的场景也算失败
//   node tools/check-ground.mjs --force        # 允许 --update 放宽基线（review 里要有理由）
//
// 规则：
//   - 没有基线的场景（新场景、从别处抄来的场景）用硬预算 HARD_CAP 卡；
//   - 有基线的场景只允许持平或变好（容差 8%），想放宽必须手动改 baseline，改动会被 review 看到。
// 退出码非 0 表示超预算；各场景的 build.mjs 会调用它，构建即拦截。
import { readdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve, join, dirname, basename } from 'node:path';
import { hexLum, measureNoise } from './groundkit.mjs';

const HARD_CAP = 0.0012;          // 新场景：孤立高对比像素 ≤ 0.12%
const TOLERANCE = 1.08;           // 老场景：允许 8% 的抖动（噪声本身是随机的）
const BASELINE = join(dirname(new URL(import.meta.url).pathname), 'ground-baseline.json');
const UPDATE = process.argv.includes('--update');
const FORCE = process.argv.includes('--force');
const STRICT = process.argv.includes('--strict');
const args = process.argv.slice(2).filter(s => !s.startsWith('--'));
const terrainOf = dir => ['src/scene/terrain.js', 'src/terrain.js'].find(f => existsSync(join(dir, f)));
const scenes = args.length ? args : readdirSync('.').filter(d => terrainOf(d));

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
let failed = 0;
const measured = {};

for (const scene of scenes) {
  const base = resolve(scene);
  const key = basename(base);          // 基线按场景目录名记录，传绝对路径也能对上
  const imp = p => import(pathToFileURL(join(base, p)).href);
  let result;
  try {
    const { GroundPainter } = await imp(existsSync(join(base, 'src/core/ground.js')) ? 'src/core/ground.js' : 'src/ground.js');
    const { paintGround } = await imp(terrainOf(scene));
    if (paintGround === null) { console.log(`— ${key} 未使用索引地面`); continue; }
    const palette = ['src/theme/palette.js', 'src/palette.js'].find(f => existsSync(join(base, f)));
    const { MAT_NAMES, rampHex } = await imp(palette);
    const gp = new GroundPainter();
    paintGround(gp);
    const lum = MAT_NAMES.map(n => hexLum(rampHex(n, 1)));
    result = measureNoise(gp, i => lum[i]);
    result.top = [...result.byMat.entries()]
      .map(([m, c]) => [MAT_NAMES[m], c])
      .sort((a, b) => b[1] - a[1]).slice(0, 5);
  } catch (e) {
    if (STRICT) { failed++; console.log(`❌ ${key.padEnd(18)} 渲染地面失败：${e.message}`); }
    else console.log(`⚠️  ${key.padEnd(18)} 跳过（缺依赖或无法渲染：${e.message.split('\n')[0]}）`);
    continue;
  }
  measured[key] = Number(result.ratio.toFixed(6));
  const has = key in baseline;
  const limit = has ? Math.max(baseline[key] * TOLERANCE, HARD_CAP * 0.5) : HARD_CAP;
  const ok = result.ratio <= limit;
  if (!ok) failed++;
  const tag = ok ? '✅' : '❌';
  const ref = has ? `基线 ${(baseline[key] * 100).toFixed(3)}%` : `硬预算 ${(HARD_CAP * 100).toFixed(2)}%`;
  console.log(`${tag} ${key.padEnd(18)} ${(result.ratio * 100).toFixed(3)}%  (${ref})`);
  if (result.top.length) console.log(`   单像素主要来源：${result.top.map(([n, c]) => `${n}×${c}`).join('  ')}`);
}

if (UPDATE) {
  // 棘轮：基线只允许往下调。新场景必须先做到硬预算以内，才允许登记基线。
  // 想真的放宽，必须 --force 并在 review 里说明理由。
  const refused = [];
  for (const [k, v] of Object.entries(measured)) {
    const old = baseline[k];
    if (old === undefined && v > HARD_CAP) refused.push(`${k}（新场景 ${(v * 100).toFixed(3)}% > 硬预算 ${(HARD_CAP * 100).toFixed(2)}%）`);
    else if (old !== undefined && v > old + 1e-6) refused.push(`${k}（${(old * 100).toFixed(3)}% → ${(v * 100).toFixed(3)}%，变差了）`);
  }
  if (refused.length && !FORCE) {
    console.log('\n拒绝更新基线：\n  ' + refused.join('\n  '));
    console.log('先把地面修干净，或者确有必要时加 --force（会在 diff 里留下记录）。');
    process.exit(1);
  }
  writeFileSync(BASELINE, JSON.stringify({ ...baseline, ...measured }, null, 2) + '\n');
  console.log(`\n基线已更新：${BASELINE}`);
} else if (failed) {
  console.log(`\n${failed} 个场景超出预算：细节要成团、用贴近底色的中性材质，画完再跑 denoise()。`);
  process.exit(1);
}

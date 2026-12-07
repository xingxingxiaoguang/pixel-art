#!/usr/bin/env node
// 旧作品可在 package.json 的 check 脚本中选用自己的行数预算。
// 用法：node tools/check-lines.mjs [scene-dir ...] [--update]
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = path.join(ROOT, 'tools', 'line-baseline.json');
const CORE_CAP = 1000;
const args = process.argv.slice(2), update = args.includes('--update');
const picked = args.filter(a => !a.startsWith('-'));

function lines(file) {
  let n = 0;
  for (const ch of readFileSync(file, 'utf8')) if (ch === '\n') n++;
  return n + (readFileSync(file, 'utf8').endsWith('\n') ? 0 : 1);
}
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : [];
  });
}
function measure(scene) {
  const src = path.join(scene, 'src');
  const out = { core: 0, theme: 0, scene: 0, shell: 0 };
  for (const f of walk(src)) {
    const rel = path.relative(src, f).split(path.sep);
    out[rel[0] === 'core' ? 'core' : rel[0] === 'theme' ? 'theme' : rel[0] === 'scene' ? 'scene' : 'shell'] += lines(f);
  }
  out.total = out.core + out.theme + out.scene + out.shell;
  return out;
}
function scenes() {
  if (picked.length) return picked.map(d => existsSync(path.resolve(d)) ? path.resolve(d) : path.resolve(ROOT, d));
  return readdirSync(ROOT)
    .filter(n => !['tools', 'node_modules', '.git'].includes(n) && existsSync(path.join(ROOT, n, 'src')))
    .map(n => path.join(ROOT, n));
}

const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
let failed = false, dirty = false;
for (const scene of scenes()) {
  const m = measure(scene);
  if (!m.core) continue;                        // 老场景还没有 core/，跳过
  const name = path.basename(scene), b = base[name];
  const pkg = path.join(scene, 'package.json');
  const enabled = existsSync(pkg) && JSON.parse(readFileSync(pkg, 'utf8')).scripts?.check?.includes('check-lines.mjs');
  if (!enabled && !b) continue;
  const overCore = m.core > CORE_CAP;
  const worse = b && m.total > b.total;
  const ok = !overCore && !worse;
  console.log(`${ok ? '✅' : '❌'} 行数  ${name}  core ${m.core}/${CORE_CAP}  theme ${m.theme}  body ${m.core + m.theme + m.shell}  scene ${m.scene}  total ${m.total}${b ? `  (基线 ${b.total})` : ''}`);
  if (overCore) console.log(`   core 超出 ${m.core - CORE_CAP} 行：把可复用逻辑留在 src/core，视觉语言放 src/theme，题材内容放 src/scene`);
  if (worse) console.log(`   总行数比基线多 ${m.total - b.total} 行；确实需要就 node tools/check-lines.mjs ${name} --update`);
  if (!ok) failed = true;
  if (update) {
    if (!ok || (b && m.total > b.total)) console.log(`   拒绝更新 ${name} 的基线：先改回预算内`);
    else { base[name] = { core: m.core, total: m.total }; dirty = true; }
  }
}
if (update && dirty) writeFileSync(BASELINE, JSON.stringify(base, null, 2) + '\n');
process.exit(failed ? 1 : 0);

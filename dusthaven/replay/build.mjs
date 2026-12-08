import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { exportReplay, readExportProfile } from '../../tools/replay/export-replay.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const appendix = path.resolve(here, '../appendix');
const output = path.join(appendix, 'scene');
const { values } = parseArgs({ options: { map: { type: 'string' }, force: { type: 'boolean' } } });
const profile = await readExportProfile(path.join(here, 'profile.mjs'));
const manifest = await exportReplay({ ...profile, output, mapFile: values.map, force: values.force });
const names = ['manifest.json', ...manifest.files];

const bundled = await build({
  entryPoints: [path.join(here, 'viewer.js')], bundle: true, format: 'iife', minify: true, write: false,
  target: 'es2022', legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const offlineNames = names.filter((file) => file !== manifest.map && file !== manifest.defaultMap);
const files = Object.fromEntries(await Promise.all(offlineNames.map(async (name) => {
  const data = await readFile(path.join(output, name));
  return [name, name.endsWith('.png') ? `data:image/png;base64,${data.toString('base64')}` : JSON.parse(data)];
})));
const zip = execFileSync('python3', ['-c', `
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

folder = Path(sys.argv[1])
with ZipFile(sys.stdout.buffer, 'w') as archive:
    for name in sys.argv[2:]:
        entry = ZipInfo(name)
        entry.compress_type = ZIP_DEFLATED
        entry.external_attr = 0o644 << 16
        archive.writestr(entry, (folder / name).read_bytes(), compresslevel=6)
`, output, ...names], { maxBuffer: 64 * 1024 * 1024 });
await Promise.all([
  writeFile(path.join(appendix, 'index.html'), await readFile(path.join(here, 'appendix.html'))),
  writeFile(path.join(appendix, 'viewer.js'), bundled.outputFiles[0].text.replace(/[ \t]+$/gm, '')),
  writeFile(path.join(appendix, 'replay-data.js'), `window.__dusthavenReplayFiles = ${JSON.stringify(files)};\n`),
  writeFile(path.join(appendix, 'dusthaven-tiled.zip'), zip),
]);
console.log('场景附录已生成。打开 dusthaven/appendix/index.html 查看 TMJ 重放。');

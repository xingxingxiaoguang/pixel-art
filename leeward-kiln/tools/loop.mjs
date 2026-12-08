import { openScene, dataUrlToBuffer } from './lib/capture.mjs';
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const project = process.cwd();
const art = JSON.parse(await readFile('src/art.json','utf8'));
const fps = art.animation.stepFps, duration = art.animation.duration;
const temp = await mkdtemp(path.join(tmpdir(),'kiln-wind-'));
try {
  const { browser, page, errors } = await openScene(path.join(project,'index.html'));
  try {
    for (let i=0;i<duration*fps;i++) {
      const png = await page.evaluate(t=>{
        window.__pixelScene.freeze(t);
        return document.getElementById('view').toDataURL();
      }, i/fps);
      await writeFile(path.join(temp,String(i).padStart(3,'0')+'.png'),dataUrlToBuffer(png));
    }
    if (errors.length) throw new Error(errors.join('\n'));
  } finally { await browser.close(); }
  await mkdir('shots',{recursive:true});
  execFileSync('python3',['-c',`
from pathlib import Path
from PIL import Image
import sys
frames = [Image.open(p).convert('RGB') for p in sorted(Path(sys.argv[1]).glob('*.png'))]
frames[0].save(sys.argv[2], save_all=True, append_images=frames[1:], lossless=True,
               duration=round(1000/int(sys.argv[3])), loop=0, method=5)
`,temp,'shots/kiln-loop.webp',String(fps)],{stdio:'inherit'});
  console.log('已写入 shots/kiln-loop.webp');
} finally { await rm(temp,{recursive:true,force:true}); }

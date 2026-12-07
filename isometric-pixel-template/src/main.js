import { ART } from './config.js';
import { buildWorld } from './scene/world.js';
import { createPipeline } from './core/pipeline.js';
import { exportGLB } from './export.js';

const canvas = document.getElementById('view');
const world = buildWorld();
const p = createPipeline(canvas, world);
addEventListener('resize', () => { p.layout(); p.render(); });

const frameInterval = ART.animation?.renderFps ? 1000 / ART.animation.renderFps : 0;
let last = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (now - last < frameInterval) return;
  last = now;
  if (p.frozen === null) p.sampleTime(now / 1000);
  p.render();
  window.__frames = ++frames;
}
p.sampleTime(0);
p.render();
if (world.updaters?.length || ART.animation) requestAnimationFrame(loop);

p.exportGLB = () => exportGLB(p.scene, p.postMat);
window.__pixelScene = window.__wasteland = p;

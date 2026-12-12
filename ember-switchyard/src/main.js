import * as theme from './theme/palette.js';
import { setProjectPalette } from './core/world.js';
import { ART } from './config.js';
import { buildWorld } from './scene/world.js';
import { createPipeline } from './core/pipeline.js';
import { exportGLB } from './export.js';

async function start() {
  const canvas = document.getElementById('view');
  // 等模型和纹理加载完成再发布取景接口，避免烘出只有部分资产的首帧。
  setProjectPalette(theme.palette ?? theme);
  const world = await buildWorld();
  const p = createPipeline(canvas, world);
  addEventListener('resize', () => {
    p.layout();
    p.render();
  });

  const frameInterval = ART.animation?.renderFps ? 1000 / ART.animation.renderFps : 0;
  let last = 0,
    frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (p.frozen !== null || now - last < frameInterval) return;
    last = now;
    p.sampleTime(now / 1000);
    p.render();
    window.__frames = ++frames;
  }
  p.sampleTime(0);
  p.render();
  if (world.updaters?.length || ART.animation) requestAnimationFrame(loop);

  p.exportGLB = () => exportGLB(p.scene, p.postMat);
  window.__pixelScene = window.__wasteland = p;
  function pickView() {
    let name;
    try { name = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!p.frameNames().includes(name)) return;
    const control = [...document.querySelectorAll('button[data-frame],button[data-view]')]
      .find(b => (b.dataset.frame ?? b.dataset.view) === name);
    if (control) control.click();
    else p.setFrame(name);
  }
  addEventListener('hashchange', pickView);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', pickView, {once:true});
  else pickView();
}

start().catch((error) => {
  console.error(error);
  window.__pixelSceneError = String(error);
  document.body.textContent = String(error);
});

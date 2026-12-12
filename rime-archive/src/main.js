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
  function fitCanvas() {
    const reserved = document.querySelector('header').offsetHeight + document.querySelector('footer').offsetHeight;
    const available = Math.min(innerWidth / canvas.width, Math.max(1, innerHeight - reserved - 12) / canvas.height);
    const scale = available >= 1 ? Math.floor(available) : available;
    canvas.style.width = Math.floor(canvas.width * scale) + 'px';
    canvas.style.height = Math.floor(canvas.height * scale) + 'px';
  }
  addEventListener('resize', () => {
    p.layout();
    fitCanvas();
    p.render();
  });

  const controls = document.querySelector('nav');
  const stations = ART.frames ?? [];
  const pick = name => {
    p.setFrame(name);
    fitCanvas();
    for (const button of controls.children) button.setAttribute('aria-pressed', String(button.dataset.frame === name));
  };
  for (const frame of stations) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = frame.label;
    button.dataset.frame = frame.name;
    button.addEventListener('click', () => { location.hash = frame.name; pick(frame.name); });
    controls.appendChild(button);
  }
  const selected = location.hash.slice(1);
  pick(stations.some(frame => frame.name === selected) ? selected : 'field');
  addEventListener('hashchange', () => {
    const name = location.hash.slice(1);
    if (stations.some(frame => frame.name === name)) pick(name);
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
}

start().catch((error) => {
  console.error(error);
  window.__pixelSceneError = String(error);
  document.body.textContent = String(error);
});

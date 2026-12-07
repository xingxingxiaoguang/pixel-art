// 入口：只做 DOM 交互、帧循环与 window API；渲染管线在 core/pipeline.js，场景在 scene/。
import { FRAMES } from './config.js';
import { buildWorld } from './scene/world.js';
import { createPipeline } from './core/pipeline.js';
import { exportGLB } from './export.js';

const canvas = document.getElementById('view');
const world = buildWorld();
const p = createPipeline(canvas, world);
const hud = document.getElementById('hud');

// ── 交互：拖拽平移、滚轮缩放、键盘 ──
let drag = null;
canvas.addEventListener('pointerdown', e => {
  drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  const scale = canvas.clientWidth / p.view[0];
  p.panBy(-Math.round((e.clientX - drag.x) / scale), Math.round((e.clientY - drag.y) / scale));
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = () => { drag = null; canvas.style.cursor = 'grab'; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', e => { e.preventDefault(); p.setZoom(p.zoom + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
addEventListener('resize', () => p.layout());

function exportPng() {
  const a = document.createElement('a');
  a.download = `scene-${p.view[0]}x${p.view[1]}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}
addEventListener('keydown', e => {
  const step = 12;
  switch (e.key) {
    case 'ArrowLeft': case 'a': case 'A': p.panBy(-step, 0); return;
    case 'ArrowRight': case 'd': case 'D': p.panBy(step, 0); return;
    case 'ArrowUp': case 'w': case 'W': p.panBy(0, step); return;
    case 'ArrowDown': case 's': case 'S': p.panBy(0, -step); return;
    case 'z': case 'Z': p.setZoom((p.zoom + 1) % 3); return;
    case 'r': case 'R': case '0': p.reset(); return;
    case 'p': case 'P': exportPng(); return;
    case 'h': case 'H': hud.classList.toggle('off'); return;
    default: return;
  }
});

// ── 帧循环：15fps 渲染，动画时间按 1/8 秒步进（像素动画的节奏）──
const FPS = 15;
let last = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (now - last < 1000 / FPS) return;
  last = now;
  if (p.frozen === null) {
    const t = Math.floor(now / 125) / 8;
    for (const u of world.updaters) u(t, now / 1000);
    p.postMat.uniforms.uWindTime.value = now / 1000;
  }
  p.render();
  window.__frames = ++frames;
}
requestAnimationFrame(loop);

window.__wasteland = {
  ...p,
  get frame() { return p.frame; }, get view() { return p.view; },
  get frozen() { return p.frozen; }, get zoom() { return p.zoom; },
  exportGLB: () => exportGLB(p.scene, p.postMat),
  freeze(t = 0.75) { p.freeze(t); },
  unfreeze() { p.unfreeze(); },
};

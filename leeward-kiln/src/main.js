import { ART } from './config.js';
import { buildWorld } from './scene/world.js';
import { createPipeline } from './core/pipeline.js';

function start() {
  const canvas = document.getElementById('view');
  const world = buildWorld();
  const scene = createPipeline(canvas, world);
  const button = document.getElementById('motion');
  const interval = 1000 / ART.animation.renderFps;
  let elapsed = 0, previous = null, lastFrame = 0;

  function render(now) {
    requestAnimationFrame(render);
    if (scene.frozen !== null || document.hidden) {
      previous = null;
      return;
    }
    if (previous !== null) elapsed += (now - previous) / 1000;
    previous = now;
    if (now - lastFrame < interval) return;
    lastFrame = now;
    scene.sampleTime(elapsed);
    scene.render();
  }
  function toggleMotion() {
    if (scene.frozen === null) {
      scene.freeze(elapsed);
      button.textContent = '继续风动';
    } else {
      elapsed = scene.frozen;
      previous = null;
      scene.unfreeze();
      button.textContent = '暂停风动';
    }
  }

  window.addEventListener('resize', () => { scene.layout(); scene.render(); });
  button.addEventListener('click', toggleMotion);
  scene.sampleTime(0);
  scene.render();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) toggleMotion();
  requestAnimationFrame(render);
  window.__pixelScene = scene;
}

try { start(); } catch (error) {
  console.error(error);
  window.__pixelSceneError = String(error);
  document.getElementById('view').hidden = true;
  document.getElementById('motion').hidden = true;
  document.getElementById('still').hidden = false;
}

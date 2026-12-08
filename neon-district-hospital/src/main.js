import './template.html';
import { ART } from './config.js';
import { createPipeline } from './core/pipeline.js';
import { buildWorld } from './scene/world.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#view');
const pause = $('#pause');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let running = !reduced.matches, time = 0, last = 0, tick = 0;

try {
  const p = createPipeline(canvas, buildWorld());
  const buttons = ART.frames.map((frame, i) => {
    const button = document.createElement('button');
    button.innerHTML = `<span aria-hidden="true">0${i+1}</span> ${frame.label}`;
    button.type = 'button';
    button.addEventListener('click', () => go(frame.name, true));
    $('#frames').append(button);
    return button;
  });
  function go(name, hash = false) {
    const i = ART.frames.findIndex((frame) => frame.name === name);
    if (i < 0) return;
    const f = p.setFrame(name);
    buttons.forEach((btn, j) => btn.setAttribute('aria-pressed', String(j === i)));
    $('#camera').textContent = `CAM 0${i+1} / ${f.name.toUpperCase()}`;
    $('#pixels').textContent = p.view.join(' × ');
    if (hash) history.replaceState(null, '', '#' + f.name);
  }
  function draw(t) {
    p.sampleTime(t); p.render();
  }
  function syncPause() {
    pause.setAttribute('aria-pressed', String(!running));
    $('#motion').textContent = running ? '暂停' : '播放';
    $('#motion-icon').textContent = running ? '❚❚' : '▶';
    $('#signal').classList.toggle('hold', !running);
    $('#signal-label').textContent = running ? 'LIVE' : 'HOLD';
    last = 0;
  }
  function setRunning(value) {
    running = value;
    p.unfreeze();
    syncPause();
  }
  pause.addEventListener('click', () => setRunning(!running));
  reduced.addEventListener('change', (event) => setRunning(!event.matches));
  addEventListener('hashchange', () => go(location.hash.slice(1) || 'district'));
  addEventListener('keydown', (event) => {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
    const i = Number(event.key) - 1;
    if (ART.frames[i]) go(ART.frames[i].name, true);
  });
  addEventListener('visibilitychange', () => { last = 0; });
  addEventListener('resize', () => { p.layout(); p.render(); });
  const frame = location.hash.slice(1);
  go(p.frameNames().includes(frame) ? frame : 'district');
  syncPause();
  draw(0);
  canvas.dataset.ready = 'true';
  $('#still').hidden = true;
  const fps = ART.animation.renderFps;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!running || p.frozen !== null || document.hidden) return;
    if (now - tick < 1000 / fps - 1) return;
    if (last) time = (time + (now-last)/1000) % ART.animation.loopSeconds;
    tick = last = now;
    draw(time);
  }
  requestAnimationFrame(loop);
  window.__pixelScene = p;
} catch (error) {
  console.error(error);
  window.__pixelSceneError = String(error);
  $('#status').hidden = false;
  pause.disabled = true;
  $('#signal-label').textContent = 'STILL';
}

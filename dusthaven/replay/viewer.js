import { Application, Sprite } from 'pixi.js';
import { createDepthSurface, OutdoorReplay } from '../../tools/replay/pixi/replay.js';
import { outdoorLightPresets } from '../../tools/replay/pixi/outdoor-lighting.js';
import { fetchResources } from '../../tools/replay/pixi/resources.js';
import { ART, CAM_TARGET, FRAMES, G, viewSizes } from '../src/config.js';

const get = (id) => document.getElementById(id);
const frameNames = { village: '聚落全景', gate: '聚落入口', workshop: '修理铺', square: '水站广场' };
const lights = { ...outdoorLightPresets, afternoon: { ...outdoorLightPresets.afternoon, direction: ART.lightDir } };

function fileScript() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './replay-data.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('找不到附录的离线数据。请保留附录的完整文件夹。'));
    document.head.append(script);
  });
}

async function openFiles(base) {
  if (location.protocol !== 'file:') return undefined;
  await fileScript();
  const files = window.__dusthavenReplayFiles;
  delete window.__dusthavenReplayFiles;
  function read(url) {
    const key = url.href.startsWith(base.href) && url.href.slice(base.href.length);
    if (!key || !Object.hasOwn(files, key)) throw new Error(`找不到场景文件 ${url.pathname}`);
    return files[key];
  }
  return { json: async (url) => structuredClone(read(url)), image: (url) => fetchResources.image(new URL(read(url))) };
}

function clearColor(light) {
  if (light === 'moon') return [0.12, 0.15, 0.19, 1];
  const color = parseInt(ART.background.slice(1), 16);
  return [color >> 16, (color >> 8) & 255, color & 255].map((channel) => channel / 255).concat(1);
}

function buttons(group, choose) {
  for (const button of group.querySelectorAll('button[data-id]')) {
    button.addEventListener('click', () => {
      for (const other of group.querySelectorAll('button[data-id]')) other.setAttribute('aria-pressed', String(other === button));
      choose(button.dataset.id);
    });
  }
}

async function start() {
  const base = new URL('./scene/', document.baseURI);
  const mapUrl = new URL('map.tmj', base);
  const resources = await openFiles(base);
  const scene = await OutdoorReplay.load({ manifestUrl: new URL('manifest.json', base), mapUrl, resources });
  const app = new Application();
  const sizes = viewSizes(ART.resolution);
  await app.init({ width: sizes[0][0], height: sizes[0][1], preference: 'webgl', resolution: 1, antialias: false, autoStart: false });
  if (!globalThis.WebGL2RenderingContext || !(app.renderer.gl instanceof WebGL2RenderingContext)) {
    throw new Error('场景重放需要 WebGL2。');
  }
  get('viewport').append(app.canvas);
  app.canvas.setAttribute('aria-label', '尘港场景，拖动平移');
  app.canvas.tabIndex = 0;
  const presentation = new Sprite();
  app.stage.addChild(presentation);
  const frames = FRAMES.length ? FRAMES : [{ name: 'village', target: CAM_TARGET }];
  const frameGroup = get('frames');
  let view, light = 'afternoon', output, drag;

  function draw() {
    scene.setView(view.x, view.z, ...view.size);
    scene.render(app.renderer, output.target);
    app.renderer.render({ container: app.stage });
  }

  function pickFrame(name) {
    const frame = frames.find((item) => item.name === name);
    const [x, z] = frame.target.map((value) => value * G / ART.scene.pixelsPerMeter);
    const size = sizes[frame.zoom ?? 0];
    view = { x, z, size };
    if (!output || output.texture.width !== size[0] || output.texture.height !== size[1]) {
      const previous = output;
      app.renderer.resize(...size);
      output = createDepthSurface(...size, clearColor(light));
      presentation.texture = output.texture;
      previous?.destroy();
    }
    get('viewport').style.aspectRatio = size.join('/');
    const scale = Math.max(1, Math.floor(sizes[0][0] / size[0]));
    get('viewport').style.maxWidth = `${size[0] * scale + 2}px`;
    get('frame-size').textContent = size.join(' × ');
    draw();
  }

  for (const frame of frames) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = frame.name;
    button.textContent = frameNames[frame.name] ?? frame.name;
    button.setAttribute('aria-pressed', String(frame === frames[0]));
    frameGroup.append(button);
  }
  buttons(frameGroup, pickFrame);
  buttons(get('lights'), (id) => {
    light = id;
    scene.setLight(lights[id]);
    output.target.colorAttachments[0].clearValue = clearColor(id);
    draw();
  });
  get('pass').addEventListener('change', (event) => {
    scene.setDisplay({ channel: event.target.value });
    draw();
  });

  function pan(dx, dy) {
    const { a, b, c, d } = scene.viewToGround;
    const { origin, cellSize, width, height } = scene.map.terrain;
    view.x = Math.min(origin[0] + width * cellSize + 16, Math.max(origin[0] - 16, view.x - a * dx - c * dy));
    view.z = Math.min(origin[1] + height * cellSize + 16, Math.max(origin[1] - 16, view.z - b * dx - d * dy));
    draw();
  }
  app.canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    app.canvas.setPointerCapture(event.pointerId);
  });
  app.canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const rect = app.canvas.getBoundingClientRect();
    pan((event.clientX - drag.x) * view.size[0] / rect.width, (event.clientY - drag.y) * view.size[1] / rect.height);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  app.canvas.addEventListener('lostpointercapture', () => { drag = null; });
  app.canvas.addEventListener('keydown', (event) => {
    const directions = { ArrowLeft: [16, 0], ArrowRight: [-16, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] };
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    pan(...directions[event.key]);
  });

  scene.setLight(lights.afternoon);
  pickFrame(frames[0].name);
  get('map-summary').textContent = `${scene.map.terrain.width} × ${scene.map.terrain.height} 格地表 · ${scene.actors.length} 个绘制实例 · ${scene.map.fences.length} 条栅栏路径`;
  get('scene-tools').disabled = false;
  get('status').hidden = true;
  window.__dusthavenReplay = {
    mapUrl: mapUrl.href, scene,
    pixels: () => app.renderer.extract.pixels({ target: output.texture }).pixels,
  };
}

start().catch((error) => {
  get('status').textContent = error.message;
  window.__dusthavenReplayError = String(error);
  console.error(error);
});

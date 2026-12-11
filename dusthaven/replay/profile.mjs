import { ART, CAM_DIR } from '../src/config.js';

export default {
  prefix: 'dusthaven',
  source: './source.js',
  inputs: ['../src', './architecture.js', '../../isometric-pixel-template/src/core/glyphs.js'],
  normalizeInput: (map) => ({
    ...map,
    objects: map.objects.filter(({ asset }) => asset !== 'plateau-edge' && asset !== 'plateau-diagonal'),
  }),
  fenceKits: {
    scrap: { step: 4, panel: 'fence-panel', post: 'fence-post', corner: 'fence-post', thickness: 0.23, postWidth: 0.15 },
  },
  config: {
    pixelsPerUnit: ART.scene.pixelsPerMeter,
    captureSize: 384,
    cameraDirection: CAM_DIR,
    cameraDistance: 64,
    depth: { min: -48, max: 48, encoding: 'rg16-unorm' },
    viewDepthSpan: 160,
    outlines: ART.outline.enabled,
    groundContact: ART.outline.groundContact,
    padding: 2,
    rotations: [0, 90, 180, 270],
    atlasSize: 2048,
    terrain: {
      texelsPerUnit: 16, chunkCells: 8, outside: 'sand', surfaceHeight: 0.01,
      materials: {
        sand: {},
        grass: { edge: { into: 'sand', width: 5, step: 2 } },
        asphalt: { edge: { into: 'sand', width: 3, step: 2 } },
        concrete: { edge: { into: 'sand', width: 3, step: 2 } },
        flagstone: { edge: { into: 'sand', width: 4, step: 2 } },
      },
    },
  },
};

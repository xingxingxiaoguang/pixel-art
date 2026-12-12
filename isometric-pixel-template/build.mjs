import { fileURLToPath } from 'node:url';
import { buildScene } from '../tools/lib/scene-build.mjs';

await buildScene(fileURLToPath(new URL('.', import.meta.url)));

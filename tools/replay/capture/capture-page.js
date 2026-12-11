import { AssetCapture } from "./capture.js";

window.openReplayCapture = async (sourceUrl, config) => {
  const { default: openSource } = await import(/* @vite-ignore */ sourceUrl);
  const source = await openSource(config);
  const capture = new AssetCapture(config, source);
  window.replayCapture = {
    render: (spec, emission, contactHeight) => capture.render(spec, emission, contactHeight),
    caster: (id) => capture.caster(id),
    terrainTextures(names) {
      return Object.fromEntries(names.map((name) => {
        const image = source.terrainTexture(name);
        if (!image?.width || !image?.height) throw new Error(`Missing terrain texture: ${name}`);
        let canvas = image;
        if (!image.toDataURL) {
          canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.getContext("2d").drawImage(image, 0, 0);
        }
        return [name, { width: canvas.width, height: canvas.height, png: canvas.toDataURL("image/png").split(",")[1] }];
      }));
    },
  };
  return { assets: source.assets, map: source.map, projection: capture.describe(),
    interiors: source.interiors ?? {}, omissions: source.omissions ?? [] };
};

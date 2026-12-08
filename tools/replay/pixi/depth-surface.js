import { RenderTarget, RenderTexture, TextureSource } from "pixi.js";

export function createDepthSurface(width, height, clearValue = [0.63, 0.67, 0.55, 1]) {
  const texture = RenderTexture.create({ width, height, resolution: 1, scaleMode: "nearest", antialias: false });
  const depth = new TextureSource({ width, height, format: "depth24plus-stencil8" });
  const target = new RenderTarget({
    colorAttachments: [{ texture: texture.source, clearValue }],
    depthStencilAttachment: {
      texture: depth,
      depthLoadOp: "clear", depthClearValue: 1, stencilLoadOp: "clear", stencilClearValue: 0,
    },
  });
  return {
    texture, target,
    destroy() {
      if (texture.destroyed) return;
      target.destroy();
      depth.destroy();
      texture.destroy(true);
    },
  };
}

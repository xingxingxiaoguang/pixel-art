# {{SCENE_TITLE}}

创作从空场景和空色板开始。在 `src/scene/` 定义内容，在 `src/theme/` 定义材质，在 `src/art.json` 记录作品选用的画幅和渲染参数。初始画布透明。

```bash
npm install
npm run build
npm run shot
```

没有命名机位时，出图为 `shots/view.png`。需要固定像素尺寸时设置 `art.json` 的 `resolution`。默认视口模式的尺寸取自打开页面的浏览器，自动截图使用工具的固定视口。

脚本接口与交付命令见 [AGENTS.md](AGENTS.md)。截图工具需要 Playwright 与 Chromium；可在项目目录执行 `npm install -D playwright` 和 `npx playwright install chromium`。

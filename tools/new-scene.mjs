import path from 'node:path';
import { parseArgs } from 'node:util';
import { scaffoldScene, template } from './lib/scaffold.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { example: { type: 'string' }, choose: { type: 'string', multiple: true } },
});
const [name] = positionals;
if (positionals.length !== 1 || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  throw new Error('用法：npm run scene:new -- my-scene [--example harbour] [--choose 键=值]');
}
const overrides = Object.create(null);
for (const item of values.choose ?? []) {
  const parts = item.split('=');
  if (parts.length !== 2 || parts.some((s) => !s) || Object.hasOwn(overrides, parts[0]))
    throw new Error(`每项 --choose 使用唯一的 键=值，收到 ${item}`);
  overrides[parts[0]] = parts[1];
}
await scaffoldScene(path.resolve(template, '..', name), values.example, overrides);
console.log(`已创建 ${name}/。进入目录后运行 npm install 和 npm run dev，打开终端显示的 HTML 文件。第一步改哪里写在 ${name}/README.md。`);

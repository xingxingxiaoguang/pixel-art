import {SourceMap} from 'node:module';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {openScene} from './capture.mjs';

// 只在取景浏览器记录建模调用点，正式页面无堆栈、无源码映射文件。
function enableTrace() {
  globalThis.__pixelTrace = () => [...new Error().stack.matchAll(/\/scene\.js:(\d+):(\d+)/g)]
    .map(([,line,column])=>[Number(line)-1,Number(column)-1]);
}

export async function withSourcePage(dir, source, inspect) {
  const temp = await mkdtemp(path.join(os.tmpdir(),'pixel-inspect-'));
  let browser;
  try {
    // 独立脚本避免内联 HTML 转义改变源映射的列号。
    const doc = source.page.replace('/*__BUNDLE__*/','</script><script src="scene.js">');
    const file = path.join(temp,'index.html');
    await writeFile(file,doc);
    await writeFile(path.join(temp,'scene.js'),source.js);
    const session = await openScene(file,{sceneDir:dir,init:enableTrace});
    browser = session.browser;
    const map = new SourceMap(source.map);
    function locate(item) {
      if (!item?.trace) return;
      const calls = item.trace.map(([line,col])=>map.findEntry(line,col))
        .filter(hit=>hit?.originalSource?.startsWith('src/scene/'))
        .map(hit=>hit.originalSource+':'+(hit.originalLine+1));
      delete item.trace;
      if (calls.length) item.source = [...new Set(calls)].reverse();
    }
    await inspect(session.page, locate);
    if (session.errors.length) throw Error(session.errors.join('\n'));
  } finally {
    await browser?.close();
    await rm(temp,{recursive:true,force:true});
  }
}

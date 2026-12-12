#!/usr/bin/env node
import {parseArgs} from 'node:util';
import path from 'node:path';
import {openScene,renderPage} from './lib/capture.mjs';
import {sampleCatalog,saveSprites} from './lib/sprites.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{out:{type:'string'}}});
const dir=path.resolve(positionals[0]??'.'), html=renderPage(dir);
const out=path.resolve(values.out??path.join(dir,'shots','sprites'));
const {browser,page,errors}=await openScene(html);
try {
  const images=await sampleCatalog(page,html);
  if(errors.length)throw Error(errors.join('\n'));
  await saveSprites(out,images,path.basename(dir));
  console.log(images.length+' 张原生精灵 · '+out);
} finally {await browser.close()}

// 取景台、文字摘要和 JSON 都引用同一组观测记录。只对作者选定的关系提供特写。
const identity = ({id,key,name,source}) => ({id,key,name,source});
function resolve(label, catalog, rows) {
  const keyed = catalog.filter(o=>o.key===label);
  const matches = keyed.length ? keyed : catalog.filter(o=>o.name===label);
  const row = rows.find(o=>o.id===matches[0]?.id);
  if (matches.length>1) return {label,found:false,status:'ambiguous',matches:matches.map(identity)};
  if (!matches.length) return {label,found:false,status:'unknown'};
  if (!row) return {label,found:false,status:'no-sample',...identity(matches[0]),extent:matches[0].extent};
  return {label,id:row.id,found:row.visible>0,status:row.visible?'visible':'hidden'};
}

// 按画内独绘包围框测量横向和纵向间隔。投影重叠不代表三维相交。
function neighbors(row, rows, radius) {
  const [x,y,r,b] = row.box;
  return rows.filter(other=>other.id!==row.id).map(other=>{
    const [u,v,s,t] = other.box;
    const gap = Math.max(0,u-r,x-s,v-b,y-t);
    return {...identity(other),gap};
  }).filter(o=>o.gap<=radius).sort((a,b)=>a.gap-b.gap);
}

export function prepareView(view, frame, opts, locate) {
  const {rows,query,catalog} = view;
  const records = new Map([...catalog,...rows].map(o=>[o.id,o]));
  delete view.catalog;
  for (const row of records.values()) locate(row);
  for (const hit of [...(query.surface?.hits??[]),query.pick?.hit].filter(Boolean)) {
    locate(hit);
    for (const k of ['at','normal']) hit[k] = hit[k].map(v=>+v.toFixed(5));
  }
  const items = [...records.values()];
  const seen=new Set(), duplicates=new Set();
  for (const {key} of items) {
    if (!key) continue;
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  view.duplicateKeys=[...duplicates];
  view.watch = opts['images-only'] ? [] : (frame.watch??[]).map(q=>resolve(q,items,rows));
  view.warnings = rows.filter(o=>!o.edge && o.visible<opts.attention*o.solo).map(o=>o.id);
  if (opts.object) query.object = resolve(opts.object,items,rows);
  if (query.region) for (const m of query.region.members) Object.assign(m,identity(records.get(m.id)));
  if (query.pick?.id) Object.assign(query.pick,identity(records.get(query.pick.id)));
  const target = query.object ?? query.pick;
  const watched = view.watch.find(q=>q.found) ?? view.watch.find(q=>q.status==='hidden');
  view.focus = target ? target.id : !query.region ? watched?.id : undefined;
  const row = rows.find(o=>o.id===view.focus);
  if (row && opts.nearby!==undefined) query.nearby = neighbors(row,rows,opts.nearby);
  const rect = query.region?.rect;
  if (rect) return {rect};
  if (!row) return;
  const [l,t,r,b] = row.box;
  const x = Math.max(0,l-12), y = Math.max(0,t-12);
  return {rect:[x,y,Math.min(view.width,r+12)-x,Math.min(view.height,b+12)-y],row};
}

// 浏览器内输出带上下文的局部原图与独绘剪影。和取景台一样，米白为可见，橙为被遮挡。
export async function details({final,keys,row,rect}) {
  const [x,y,w,h] = rect;
  const image = async src=>{const im=new Image();im.src=src;await im.decode();return im};
  const src = await image(final);
  const tile = document.createElement('canvas');
  tile.width=w;tile.height=h;
  const ctx=tile.getContext('2d');
  ctx.drawImage(src,-x,-y);
  const scale = Math.max(1,Math.min(6,Math.floor(800/Math.max(w,h))));
  const large = document.createElement('canvas');
  large.width=w*scale;large.height=h*scale;
  const g = large.getContext('2d');
  g.imageSmoothingEnabled=false;
  const enlarge=()=>{
    g.clearRect(0,0,large.width,large.height);
    g.drawImage(tile,0,0,large.width,large.height);
    return large.toDataURL();
  };
  const result={crop:tile.toDataURL(),detail:enlarge()};
  if (row) {
    ctx.drawImage(await image(keys),-x,-y);
    const mask=ctx.getImageData(0,0,w,h), pixels=mask.data;
    for (let j=0;j<pixels.length;j+=4) {
      const active=pixels[j]+256*pixels[j+1]===row.id;
      pixels.set(active?[244,240,223,255]:[32,44,50,255],j);
    }
    for (let i=0;i<row.hidden.length;i+=2) {
      const start=row.hidden[i], local=(Math.floor(start/src.width)-y)*w+start%src.width-x;
      for (let n=0;n<row.hidden[i+1];n++) pixels.set([252,125,61,255],4*(local+n));
    }
    ctx.putImageData(mask,0,0);
    result.silhouette=enlarge();
  }
  return result;
}

export function briefView(v) {
  const {name,label,study,width,height,repeatable,changed,watch,focus,rows,files,query,crop} = v;
  const chosen = new Set(query.object||query.pick||query.region ? [focus] : watch.map(q=>q.id));
  const show = rows.filter(o=>chosen.has(o.id));
  const subjects=show.map(({hidden,touching,blockers,...row})=>({
    ...row,blockers:blockers.slice(0,4),touching:touching.slice(0,5)
  }));
  const brief = {...query};
  if (query.region) brief.region = {rect:query.region.rect,count:query.region.members.length,members:query.region.members.slice(0,8)};
  if (query.nearby) brief.nearby=query.nearby.slice(0,10);
  if (query.surface) {
    const {hits,xz}=query.surface;
    brief.surface={xz,count:hits.length,hits:hits.slice(0,12)};
  }
  const images = {final:files.final,crop:files.crop,detail:files.detail,silhouette:files.silhouette,diff:files.diff};
  // 空白工程不必先标注。给出几个实际有画面的入口，便于从原图继续定位。
  const examples = !watch.length && !query.object && !query.pick && !query.region && rows.length
    ? rows.filter(o=>o.visible).sort((a,b)=>b.visible-a.visible).slice(0,4).map(identity)
    : undefined;
  return {name,label,study,width,height,repeatable,changed,images,crop,focus,query:brief,
    watch,subjects,examples,duplicateKeys:v.duplicateKeys,
    parts:v.outsideOrEmpty===null?null:rows.length,lowVisibility:v.outsideOrEmpty===null?null:v.warnings.length};
}

export function describe(v) {
  const q=v.query;
  const lines = [v.name+' · '+v.label+'  '+v.width+'×'+v.height+'  '+v.images.final,
    v.study, v.repeatable===false?'同一时刻重画结果有变化':null];
  if (v.parts===null) lines.push('仅取画面，未测量分件');
  if (v.examples?.length) lines.push('画内示例 '+v.examples.map(o=>[o.key??o.name,o.source?.[0]].filter(Boolean).join(' ')).join('，'));
  if (v.duplicateKeys.length) lines.push('重复 ID '+v.duplicateKeys.join('、'));
  const status={unknown:'未登记',ambiguous:'同名或重复 ID',hidden:'完全遮挡','no-sample':'画外或无覆盖'};
  for (const w of q.object?[q.object]:v.watch) if (w&&!w.found) lines.push(w.label+'  '+status[w.status]);
  if (q.project) lines.push('投影 '+q.project.at+' → '+q.project.pixel);
  if (q.pick) lines.push('像素 '+q.pick.pixel+' → '+(q.pick.name??'无分件')+'  '+(q.pick.hit?.at??'无几何交点'));
  if (q.surface) lines.push('上表面 '+q.surface.count+'  '+q.surface.hits.map(o=>o.name+' y='+o.at[1]).join('，'));
  if (q.region) lines.push('区域内 '+q.region.count+' 件  '+q.region.members.map(m=>m.name+' '+m.count+'px').join('，'));
  if (q.nearby) lines.push('相邻框 '+q.nearby.map(m=>m.name+' '+m.gap+'px').join('，'));
  for (const o of v.subjects) {
    lines.push([o.key,o.name,o.role,o.intent,o.source?.join(' ← ')].filter(Boolean).join(' · '));
    if(o.extent) lines.push('Kit 范围 '+o.extent.min+' 至 '+o.extent.max+'  投影框 '+o.extent.projected);
    lines.push('画内可见 '+o.visible+'/'+o.solo+' px  余量(左上右下) '+o.margins+(o.edge?'  触边，可能裁切':''));
    for(const [label,items] of [['被遮挡',o.blockers],['紧邻',o.touching]]) {
      if(items.length) lines.push(label+' '+items.map(m=>m.name+' '+m.count+'px').join('，'));
    }
  }
  if (v.images.detail) lines.push([v.images.detail,v.images.silhouette].filter(Boolean).join('  '));
  if (v.images.diff) lines.push(v.images.diff+'  变化 '+v.changed+' px');
  return lines.filter(Boolean).join('\n  ');
}

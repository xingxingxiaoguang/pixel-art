// 在取景页中执行。单独的目标和临时几何保留作者的 ID、组线、深度和动画姿态。
// 部件键只在这一帧内有效。跨机位对照用作者给出的 key。
export function measureParts({pick, surface, region} = {}) {
  const p = window.__pixelScene;
  const {renderer, scene, camera} = p;
  const [w,h] = p.view, target = p.getRTs().idRT.clone();
  const previous = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  const clear = renderer.getClearColor({copy: color => color.clone()});
  const parts = [], meshes = [], skipped = [], temporary = [];
  const rgba = new Uint8Array(w*h*4);
  function part(name, entry, meta = {}, trace) {
    if (parts.length === 65535) throw Error('单帧分件超过 65535，请分区取景');
    const {id:key, role, intent} = meta;
    const item = { id: parts.length+1, name:meta.name ?? name, key, role, intent,
      trace:trace ?? entry.mesh.userData.trace, entry, indices: [] };
    parts.push(item);
    entry.parts.push(item);
    return item;
  }
  function register(mesh) {
    if (!mesh.isMesh && !mesh.isPoints) return;
    const src = mesh.userData.mats?.id;
    const entry = {mesh, geometry:mesh.geometry, material:mesh.material, mask:mesh.layers.mask, parts:[]};
    meshes.push(entry);
    const spec = mesh.userData.part;
    const label = mesh.name || '网格 ' + meshes.length;
    if (!src || !(Array.isArray(src) ? src : [src]).some(m => m.visible)) {
      skipped.push(label);
      mesh.layers.mask = 0;
      return;
    }
    const info = mesh.geometry.getAttribute('aInfo');
    if (!info) {
      // 沿用模型的 alpha test、变形和面朝向。透明且不写深度的粒子没有 ID。
      const key = part(label, entry, spec).id;
      const remap = source => {
        if (!source.visible) return source;
        const mat = source.clone();
        temporary.push(mat);
        mat.customProgramCacheKey = () => source.customProgramCacheKey() + '/inspect';
        mat.onBeforeCompile = (shader,r) => {
          source.onBeforeCompile(shader,r);
          if (!shader.uniforms.pixelId) throw Error('该模型缺少 pixelId 编码接口');
          shader.uniforms.pixelId.value.set(key & 255, 0, key >> 8, 0).divideScalar(255);
        };
        return mat;
      };
      mesh.material = Array.isArray(src) ? src.map(remap) : remap(src);
      return;
    }
    mesh.material = src;
    if (src.defines?.GROUND_MAP) {
      mesh.material = src.clone();
      mesh.material.uniforms = src.uniforms;
      delete mesh.material.defines.GROUND_MAP;
      temporary.push(mesh.material);
    }
    const geometry = mesh.geometry = mesh.geometry.clone();
    temporary.push(geometry);
    const aux = geometry.getAttribute('aInfo');
    const groups = new Map(), ranges = geometry.userData.pixelParts ?? [];
    // 内层先结束，逆序写入后优先采用最具体的分件名称。
    const labels = ranges.length ? new Array(aux.count) : null;
    for (const range of ranges.slice().reverse()) labels.fill(range,range.start,range.end);
    for (let i=0; i<aux.count; i++) {
      const range = labels?.[i];
      const local = info.getX(i), group = range ?? spec ?? local;
      if (!groups.has(group)) {
        const name = !spec && !range && local>1 ? label + ' · ' + local : label;
        const trace = range?.trace ?? (!spec ? geometry.userData.traces?.[local] : null);
        groups.set(group,part(name,entry,range ?? spec,trace));
      }
      const item = groups.get(group);
      aux.setX(i,item.id);
    }
    if (geometry.index && groups.size>1) throw Error('分组检测只支持 Kit 非索引三角形');
    if (groups.size>1) {
      for (let i=0; i<aux.count; i++) parts[aux.getX(i)-1].indices.push(i);
    }
  }
  function read() {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0,0);
    renderer.clear();
    renderer.render(scene,camera);
    renderer.readRenderTargetPixels(target,0,0,w,h,rgba);
  }
  // 变换后的顶点范围包括画框外部分。与画内栅格剪影分别记录，避免将裁切误认为完整露出。
  function extents() {
    const [G,V] = p.kitScale;
    const point = camera.position.clone(), {project} = p.framing;
    for (const {mesh,parts:items} of meshes) {
      if (!items.length) continue;
      const pos=mesh.geometry.getAttribute('position'), info=mesh.geometry.getAttribute('aInfo');
      for(let i=0;i<pos.count;i++) {
        const part=items.length===1?items[0]:parts[info.getX(i)-1];
        point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        const at=[point.x/G,point.y/V,point.z/G];
        const [x,y]=project(at);
        const box=part.extent??={min:at.slice(),max:at.slice(),projected:[x,y,x,y]};
        for(let j=0;j<3;j++){
          box.min[j]=Math.min(box.min[j],at[j]);
          box.max[j]=Math.max(box.max[j],at[j]);
        }
        const b=box.projected;
        b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);
        b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);
      }
    }
    for (const {extent} of parts) if(extent) {
      for (const k of ['min','max','projected']) extent[k]=extent[k].map(x=>+x.toFixed(3));
    }
  }
  const keyAt = i => rgba[i*4] + 256*rgba[i*4+2];
  try {
    scene.traverseVisible(register);
    read();
    extents();
    const full = new Uint16Array(w*h);
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(w,h);
    for (let i=0; i<full.length; i++) {
      const id = full[i] = keyAt(i);
      const offset = 4*((h-1-Math.floor(i/w))*w+i%w);
      // R,G 编码分件编号，B 留空。可交互报告在显示时另行着色。
      pixels.data.set([id&255,id>>8,0,255],offset);
    }
    ctx.putImageData(pixels,0,0);
    // 光栅分件用于判断可见性。查询三角面要在重排几何前完成，保留原始顶点编号。
    const at = (x,y) => full[x+(h-1-y)*w];
    const query = {};
    if (pick) query.pick = {pixel:pick, id:at(...pick)};
    if (pick || surface) {
      const byMesh = new Map(meshes.map(m=>[m.mesh,m]));
      const hits = opts => {
        const seen = new Set();
        return p.raycast(opts).flatMap(({object, vertex, at, normal}) => {
          const entry = byMesh.get(object);
          if (!entry?.parts.length) return [];
          const id = entry.parts.length===1 ? entry.parts[0].id : object.geometry.getAttribute('aInfo').getX(vertex);
          const k = id + '/' + at.map(n=>n.toFixed(5)).join('/');
          if (seen.has(k)) return [];
          seen.add(k);
          const {key,name,trace} = parts[id-1];
          return [{id,key,name,trace,at,normal}];
        });
      };
      if (pick) query.pick.hit = hits({pixel:pick}).find(hit=>hit.id===query.pick.id) ?? null;
      if (surface) query.surface = {xz:surface,hits:hits({xz:surface})};
    }
    if (region) {
      const [x,y,width,height] = region, counts = new Map();
      for(let j=y;j<y+height;j++) for(let i=x;i<x+width;i++){
        const id = at(i,j);
        if (id) counts.set(id,(counts.get(id)??0)+1);
      }
      query.region = {rect:region, members:[...counts].map(([id,count])=>({id,count})).sort((a,b)=>b.count-a.count)};
    }
    const touching = parts.map(()=>new Map());
    // 接触数以本件的可见像素计，同一相邻对象在八邻域中只记一次。
    const neighbors = new Set();
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      const id = at(x,y);
      if (!id) continue;
      neighbors.clear();
      for (let j=Math.max(y-1,0);j<=Math.min(y+1,h-1);j++)
        for (let i=Math.max(x-1,0);i<=Math.min(x+1,w-1);i++) {
          const other = at(i,j);
          if (other && other!==id) neighbors.add(other);
        }
      const map = touching[id-1];
      for (const n of neighbors) map.set(n, (map.get(n)??0)+1);
    }
    function relations(counts) {
      return [...counts].sort((a,b)=>b[1]-a[1]).map(([id,count])=>({
        id, key:parts[id-1]?.key, name:parts[id-1]?.name??'未归属', count
      }));
    }
    for (const {mesh,parts:items} of meshes) {
      mesh.layers.mask=0;
      if (items.length<=1) continue;
      let start=0;
      for (const item of items) {
        item.start=start;
        start+=item.indices.length;
      }
      mesh.geometry.setIndex(items.flatMap(item=>item.indices));
    }
    const rows = [];
    for (const {id,name,key,role,intent,trace,extent,entry,indices,start} of parts) {
      const {mesh,mask} = entry;
      mesh.layers.mask=mask;
      if (entry.parts.length>1) mesh.geometry.setDrawRange(start,indices.length);
      read();
      mesh.layers.mask=0;
      let solo=0, visible=0, left=w, top=h, right=-1, bottom=-1;
      const blockers = new Map(), hidden = [];
      // 只保存被遮住的连续像素段，显示剪影时可还原完全不可见的物件。
      let last = -2;
      for (let i=0; i<full.length; i++) {
        if (keyAt(i)!==id) continue;
        solo++;
        const x=i%w, y=h-1-Math.floor(i/w);
        left=Math.min(x,left); top=Math.min(y,top);
        right=Math.max(x,right); bottom=Math.max(y,bottom);
        if (full[i]===id) visible++;
        else {
          blockers.set(full[i], (blockers.get(full[i])??0)+1);
          if (x && i===last+1) hidden[hidden.length-1]++;
          else hidden.push(y*w+x,1);
          last=i;
        }
      }
      if (!solo) continue;
      rows.push({id,key,name,role,intent,trace,extent,solo,visible,hidden, box:[left,top,right+1,bottom+1],
        edge:left===0 || top===0 || right===w-1 || bottom===h-1,
        margins:[left,top,w-1-right,h-1-bottom],
        touching:relations(touching[id-1]), blockers:relations(blockers)});
    }
    const catalog = parts.map(({id,key,name,trace,extent})=>({id,key,name,trace,extent}));
    return {rows, catalog, query, skipped, outsideOrEmpty:parts.length-rows.length, keys:canvas.toDataURL()};
  } finally {
    for (const {mesh,mask,material,geometry} of meshes) {
      mesh.layers.mask=mask; mesh.material=material; mesh.geometry=geometry;
    }
    renderer.setRenderTarget(previous);
    renderer.setClearColor(clear,alpha);
    for (const obj of temporary) obj.dispose();
    target.dispose();
  }
}

import {assert,classify,ext,findLocal,pathOf,selectCompanion} from './core.js';
const auxiliary=new Set(['JSON','VAP config','YYEVA config','Atlas','Unknown']);
const raster=new Set(['PNG','Image','WebP','GIF','APNG']);

// Parse each group once; dependency identity is relative to the asset, not the entire selection.
export async function planImports(files){
  const groups=new Map(),records=[];
  for(const file of files){
    let format=classify(file.name),json;
    if(ext(file.name)==='json'){
      try{json=JSON.parse(await file.text());if(json?.kind==='motionscope-config'){records.push(json);continue;}format=classify(file.name,json);}
      catch{format='JSON';}
    }
    if(!groups.has(file.importScope))groups.set(file.importScope,[]);
    groups.get(file.importScope).push({file,format,json});
  }
  const plans=[];
  for(const group of groups.values()){
    const all=group.map(x=>x.file),paths=all.map(pathOf);
    assert(new Set(paths).size===paths.length,'导入包包含同路径资源，请分别导入。');
    const primaries=group.filter(x=>!auxiliary.has(x.format)&&!raster.has(x.format));
    const used=new Set(),planned=[];
    for(const {file,format,json} of primaries){
      const bundle=[file],add=f=>{if(f&&!bundle.includes(f)){bundle.push(f);used.add(f);}};
      const local=path=>findLocal(all,path,pathOf(file));
      // Let the adapter report missing/invalid data instead of concealing the primary entry.
      let dependencyError=null;
      try{
        if(format==='Lottie'){
          for(const a of json?.assets||[])if(typeof a?.p==='string'&&a.p&&!a.p.startsWith('data:'))add(local((a.u||'')+a.p));
        }else if(format==='Spine'){
          const atlases=group.filter(x=>x.format==='Atlas').map(x=>x.file);
          const atlas=selectCompanion(file,atlases,primaries.filter(x=>x.format==='Spine').map(x=>x.file));add(atlas);
          if(atlas){
            const {TextureAtlas}=await import('@esotericsoftware/spine-webgl');
            const parsed=new TextureAtlas(await atlas.text());
            for(const page of parsed.pages)add(findLocal(all,page.name,pathOf(atlas)));
          }
        }else if(format==='Video'){
          const sides=group.filter(x=>x.format==='VAP config').map(x=>x.file);
          add(selectCompanion(file,sides,primaries.filter(x=>x.format==='Video').map(x=>x.file)));
        }
      }catch(e){dependencyError=e.message;}
      planned.push({file,format,bundle,importBundle:all,dependencyError});
    }
    for(const {file,format} of group.filter(x=>raster.has(x.format)&&!used.has(x.file)))planned.push({file,format,bundle:[file],importBundle:all});
    plans.push(...planned);
  }
  return {plans,records,files:[...groups.values()].flat().map(x=>x.file)};
}
export const MAX_SESSION_BYTES=500*1024*1024;
export const MAX_SESSION_FILES=1500;
export function ensureSessionBudget(entries,extra=[]){
  const files=new Set(extra);
  for(const entry of entries)if(!entry.demo)for(const f of entry.importBundle||entry.bundle||[])files.add(f);
  const size=[...files].reduce((n,f)=>n+f.size,0);
  assert(files.size<=MAX_SESSION_FILES&&size<=MAX_SESSION_BYTES,'本次会话最多保留 1500 个文件 / 500 MB，先移除不用的素材包再导入。');
  return {files:files.size,size};
}

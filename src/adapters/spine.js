import {assert,canvasIn,ext,findLocal,imageFrom,resourceURL,selectCompanion} from '../core.js';
export async function spineAdapter(file,files,host,urls) {
  const S=await import('@esotericsoftware/spine-webgl');
  let json,buffer,version;
  if(ext(file.name)==='json'){json=JSON.parse(await file.text());version=json.skeleton?.spine;}
  else {buffer=new Uint8Array(await file.arrayBuffer());const input=new S.BinaryInput(buffer);input.readInt32();input.readInt32();version=input.readString();}
  assert(version?.startsWith('4.2.'),`Spine 导出版本 ${version||'未知'}：当前接入 4.2 运行时。请使用 Spine 4.2 重新导出；不同主次版本不能混用。`);
  const atlases=files.filter(f=>ext(f.name)==='atlas');assert(atlases.length,'缺少 .atlas 文件。请一并导入骨架、atlas 和纹理，或导入 ZIP。');
  const atlasFile=selectCompanion(file,atlases,files.filter(f=>['skel','json'].includes(ext(f.name))));assert(atlasFile,'无法唯一匹配 atlas，请分别导入每个骨架包。');
  const atlas=new S.TextureAtlas(await atlasFile.text()),c=canvasIn(host,720,720);const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});assert(gl,'当前浏览器无法创建 WebGL。');
  const textures=[];let renderer;
  try {
    for(const page of atlas.pages){const f=findLocal(files,page.name,atlasFile.localPath||atlasFile.name);assert(f,`缺少 Spine 纹理 ${page.name}`);const img=await imageFrom(resourceURL(f,urls));const texture=new S.GLTexture(gl,img);textures.push(texture);page.setTexture(texture);}
    const loader=new S.AtlasAttachmentLoader(atlas),reader=json?new S.SkeletonJson(loader):new S.SkeletonBinary(loader),data=reader.readSkeletonData(json||buffer),skeleton=new S.Skeleton(data);
    assert(data.animations.length,'骨架中没有可播放的动作。');
    renderer=new S.SceneRenderer(c,gl);let selected=data.animations[0].name,skin=data.skins[0]?.name||'',extraSkins=[],debug=false;
    const state=new S.AnimationState(new S.AnimationStateData(data));let entry,lastTime=0;
    const meta={format:'Spine',width:data.width||720,height:data.height||720,duration:data.animations[0].duration,fps:30,frames:Math.ceil(data.animations[0].duration*30-1e-5),frameSource:'30 FPS 检查采样，非源帧数',runtime:'spine-webgl 4.2.120',version};
    const resources=[],regionSlots=new Map();let customSkin=null,replacementTextures=[],replacements=new Map();
    for(const sk of data.skins)for(const e of sk.getAttachments()){
      const region=e.attachment;if(!(region instanceof S.RegionAttachment)||region.sequence||!region.region)continue;
      const id=JSON.stringify([sk.name,data.slots[e.slotIndex]?.name||String(e.slotIndex),e.name]);
      regionSlots.set(id,{skin:sk.name,slotIndex:e.slotIndex,name:e.name,original:region});
      resources.push({id,type:'image',label:`${sk.name} / ${data.slots[e.slotIndex]?.name} / ${e.name}`,width:Math.round(region.region.originalWidth||region.region.width),height:Math.round(region.region.originalHeight||region.region.height),range:'取决于动作、皮肤与 attachment key',policy:'原始纹理尺寸；保留 attachment 变换。mesh / sequence 不支持替换'});
    }
    function assemble(){
      const result=new S.Skin('motionscope-preview');if(data.defaultSkin)result.addSkin(data.defaultSkin);
      for(const name of [skin,...extraSkins]){const sk=data.findSkin(name);if(sk)result.addSkin(sk);}
      for(const [id,attachment] of replacements){const info=regionSlots.get(id);if(info&&result.getAttachment(info.slotIndex,info.name)===info.original)result.setAttachment(info.slotIndex,info.name,attachment);}
      customSkin=result;
    }
    assemble();
    function reset(){if(customSkin)skeleton.setSkin(customSkin);skeleton.setToSetupPose();state.clearTracks();entry=state.setAnimation(0,selected,false);}
    reset();state.apply(skeleton);skeleton.updateWorldTransform(S.Physics.none);
    const offset=new S.Vector2(),size=new S.Vector2();skeleton.getBounds(offset,size,[]);
    renderer.camera.position.x=offset.x+size.x/2;renderer.camera.position.y=offset.y+size.y/2;
    renderer.camera.viewportWidth=renderer.camera.viewportHeight=Math.max(size.x,size.y,100)*1.35;renderer.camera.update();
    function draw(t){lastTime=t;reset();entry.trackTime=t;state.apply(skeleton);skeleton.updateWorldTransform(S.Physics.none);gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);renderer.begin();renderer.drawSkeleton(skeleton,atlas.pages[0]?.pma||false);if(debug)renderer.drawSkeletonDebug(skeleton);renderer.end();}
    draw(0);
    async function replaceBatch(items){
      const result=new Map(),newTextures=[],previous=replacements,oldTextures=replacementTextures,pma=atlas.pages[0]?.pma||false;
      try{
        for(const item of items){
          const info=regionSlots.get(item.id);assert(info&&item.type==='image','无效的 Spine region attachment。');
          const img=await imageFrom(item.value),oldPma=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);let texture;
          try{gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pma);texture=new S.GLTexture(gl,img);}finally{gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,oldPma);}
          newTextures.push(texture);
          const region=new S.TextureRegion();Object.assign(region,{texture,u:0,v:0,u2:1,v2:1,width:img.naturalWidth,height:img.naturalHeight,originalWidth:img.naturalWidth,originalHeight:img.naturalHeight,offsetX:0,offsetY:0,degrees:0});
          const attachment=info.original.copy();attachment.region=region;attachment.updateRegion();result.set(item.id,attachment);
        }
        replacements=result;assemble();draw(lastTime);replacementTextures=newTextures;oldTextures.forEach(t=>t.dispose());
      }catch(e){replacements=previous;try{assemble();draw(lastTime);}catch{e.fatal=true;}newTextures.forEach(t=>t.dispose());throw e;}
    }
    function setSkins(names){extraSkins=Array.isArray(names)?names.filter(x=>x!==skin&&!!data.findSkin(x)).slice(0,20):[];assemble();draw(lastTime);}
    return {meta,resources,warnings:['Spine 4.2：支持组合现有 skins、普通 region attachment 图片替换；mesh、sequence、复杂物理不模拟。多个 atlas 的 PMA 以当前运行时为准。','Spine Runtime 使用独立许可，参见开源许可说明。'],
      getSettings:()=>({action:selected,skin,extraSkins:[...extraSkins],debug}),
      restoreSettings:s=>{if(data.findAnimation(s.action))selected=s.action;if(data.findSkin(s.skin))skin=s.skin;debug=s.debug===true;meta.duration=data.findAnimation(selected).duration;meta.frames=Math.ceil(meta.duration*30-1e-5);setSkins(s.extraSkins);draw(0);},
      actions:data.animations.map(a=>a.name),skins:data.skins.map(a=>a.name),
      setAction:name=>{selected=name;meta.duration=data.findAnimation(name).duration;meta.frames=Math.ceil(meta.duration*30-1e-5);draw(0);},
      setSkin:name=>{skin=name;extraSkins=extraSkins.filter(x=>x!==name);assemble();draw(lastTime);},setSkins,setDebug:value=>{debug=value;draw(lastTime);},
      replaceBatch,seek:async t=>draw(t),snapshot:()=>({canvas:c}),destroy:()=>{renderer.dispose();replacementTextures.forEach(t=>t.dispose());atlas.dispose();}};

  }catch(e){renderer?.dispose();textures.forEach(t=>t.dispose());throw e;}
}

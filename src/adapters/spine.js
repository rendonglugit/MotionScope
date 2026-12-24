import {assert,canvasIn,ext,findLocal,imageFrom,resourceURL,selectCompanion,validateMeta} from '../core.js';
import {spineCameraFor} from './spine-camera.js';
import {assertRasterBlob,assertRasterDataURL,MAX_RASTER_PIXELS,MAX_TEXTURE_PIXELS} from '../raster-budget.js';
export async function spineAdapter(file,files,host,urls) {
  const S=await import('@esotericsoftware/spine-webgl');
  let json,buffer,version;
  if(ext(file.name)==='json'){json=JSON.parse(await file.text());version=json.skeleton?.spine;}
  else {buffer=new Uint8Array(await file.arrayBuffer());const input=new S.BinaryInput(buffer);input.readInt32();input.readInt32();version=input.readString();}
  assert(version?.startsWith('4.2.'),`Spine 导出版本 ${version||'未知'}：当前接入 4.2 运行时。请使用 Spine 4.2 重新导出；不同主次版本不能混用。`);
  const atlases=files.filter(f=>ext(f.name)==='atlas');assert(atlases.length,'缺少 .atlas 文件。请一并导入骨架、atlas 和纹理，或导入 ZIP。');
  const atlasFile=selectCompanion(file,atlases,files.filter(f=>['skel','json'].includes(ext(f.name))));assert(atlasFile,'无法唯一匹配 atlas，请分别导入每个骨架包。');
  const atlas=new S.TextureAtlas(await atlasFile.text()),c=canvasIn(host,720,720);const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});assert(gl,'当前浏览器无法创建 WebGL。');
  const textures=[];let renderer,atlasPixels=0;
  const maxTextureSize=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),8192);
  function textureArea(width,height){
    assert(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=maxTextureSize&&height<=maxTextureSize&&width*height<=MAX_RASTER_PIXELS,'Spine 单张纹理超过设备尺寸或 16MP 预算。');
    return width*height;
  }
  try {
    // Check declared raster dimensions of every page before decoding any
    // image or allocating a GPU texture. The decoded size is checked again.
    const pages=[];let declaredPixels=0;
    for(const page of atlas.pages){
      const f=findLocal(files,page.name,atlasFile.localPath||atlasFile.name);assert(f,`缺少 Spine 纹理 ${page.name}`);
      const {width,height}=await assertRasterBlob(f);
      declaredPixels+=textureArea(width,height);
      assert(declaredPixels<=MAX_TEXTURE_PIXELS,'Spine atlas 总纹理超过 32MP 预算。');pages.push({page,file:f});
    }
    for(const {page,file:f} of pages){
      const img=await imageFrom(resourceURL(f,urls));
      atlasPixels+=textureArea(img.naturalWidth,img.naturalHeight);assert(atlasPixels<=MAX_TEXTURE_PIXELS,'Spine atlas 实际解码纹理超过 32MP 预算。');
      const texture=new S.GLTexture(gl,img);textures.push(texture);page.setTexture(texture);
    }
    const loader=new S.AtlasAttachmentLoader(atlas),reader=json?new S.SkeletonJson(loader):new S.SkeletonBinary(loader),data=reader.readSkeletonData(json||buffer),skeleton=new S.Skeleton(data);
    assert(data.animations.length,'骨架中没有可播放的动作。');
    renderer=new S.SceneRenderer(c,gl);let selected=data.animations[0].name,skin=data.skins[0]?.name||'',extraSkins=[],debug=false;
    const state=new S.AnimationState(new S.AnimationStateData(data));let entry,lastTime=0;
    const declaredSize=Number.isFinite(data.width)&&Number.isFinite(data.height)&&data.width>0&&data.height>0;
    const sampleTiming=d=>{const duration=d>0?d:1/30;return {duration,frames:Math.max(1,Math.ceil(duration*30-1e-5))};};
    const initialTiming=sampleTiming(data.animations[0].duration);
    const meta={format:'Spine',width:declaredSize?data.width:c.width,height:declaredSize?data.height:c.height,dimensionSource:declaredSize?'骨架声明范围（世界坐标单位）':'未声明骨架尺寸，使用预览分辨率',captureWidth:c.width,captureHeight:c.height,...initialTiming,fps:30,frameSource:'30 FPS 检查采样，非源帧数',runtime:'spine-webgl 4.2.120',version};
    validateMeta(meta);
    const resources=[],regionSlots=new Map();let customSkin=null,replacementTextures=[],replacements=new Map();
    for(const sk of data.skins)for(const e of sk.getAttachments()){
      const region=e.attachment;if(!(region instanceof S.RegionAttachment)||region.sequence||!region.region)continue;
      const id=JSON.stringify([sk.name,data.slots[e.slotIndex]?.name||String(e.slotIndex),e.name]);
      regionSlots.set(id,{skin:sk.name,slotIndex:e.slotIndex,name:e.name,original:region});
      resources.push({id,type:'image',label:`${sk.name} / ${data.slots[e.slotIndex]?.name} / ${e.name}`,width:Math.round(region.region.originalWidth||region.region.width),height:Math.round(region.region.originalHeight||region.region.height),range:'取决于动作、皮肤与 attachment key',policy:'原始纹理尺寸；保留 attachment 变换。mesh / sequence 不支持替换'});
    }
    function assemble(){
      const result=new S.Skin('motionscope-preview');if(data.defaultSkin)result.addSkin(data.defaultSkin);
      for(const name of [skin,...extraSkins]){const sk=name&&data.findSkin(name);if(sk)result.addSkin(sk);}
      for(const [id,attachment] of replacements){const info=regionSlots.get(id);if(info&&result.getAttachment(info.slotIndex,info.name)===info.original)result.setAttachment(info.slotIndex,info.name,attachment);}
      customSkin=result;
    }
    function pose(t){
      if(customSkin)skeleton.setSkin(customSkin);skeleton.setToSetupPose();
      state.clearTracks();entry=state.setAnimation(0,selected,false);entry.trackTime=t;
      state.apply(skeleton);skeleton.updateWorldTransform(S.Physics.none);
    }
    function fitMotion(){
      const animation=data.findAnimation(selected),offset=new S.Vector2(),size=new S.Vector2(),temp=[];
      const framing=spineCameraFor(animation.duration,animation.timelines,t=>{
        pose(t);skeleton.getBounds(offset,size,temp);return {x:offset.x,y:offset.y,width:size.x,height:size.y};
      },{x:data.x,y:data.y,width:data.width,height:data.height});
      renderer.camera.position.x=framing.x;renderer.camera.position.y=framing.y;
      renderer.camera.viewportWidth=renderer.camera.viewportHeight=framing.extent;renderer.camera.update();
      // Report the actual framing projection and resolution, distinct from
      // declared skeleton dimensions; re-fit only when action/skin/content changes.
      meta.framing=framing;
    }
    function draw(t){lastTime=t;pose(t);gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);renderer.begin();renderer.drawSkeleton(skeleton,atlas.pages[0]?.pma||false);if(debug)renderer.drawSkeletonDebug(skeleton);renderer.end();}
    function rebuildView(t){assemble();fitMotion();draw(t);}
    rebuildView(0);
    async function replaceBatch(items){
      const result=new Map(),newTextures=[],previous=replacements,oldTextures=replacementTextures,pma=atlas.pages[0]?.pma||false;
      let replacementPixels=0;
      try{
        let declaredPixels=atlasPixels;
        for(const item of items){
          assert(regionSlots.has(item.id)&&item.type==='image','无效的 Spine region attachment。');
          const {width,height}=assertRasterDataURL(item.value);
          declaredPixels+=textureArea(width,height);
          assert(declaredPixels<=MAX_TEXTURE_PIXELS,'Spine atlas 和动态替换的总纹理超过 32MP 预算。');
        }
        for(const item of items){
          const info=regionSlots.get(item.id);
          const img=await imageFrom(item.value),oldPma=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);let texture;
          replacementPixels+=textureArea(img.naturalWidth,img.naturalHeight);
          assert(atlasPixels+replacementPixels<=MAX_TEXTURE_PIXELS,'Spine atlas 和动态替换的总纹理超过 32MP 预算。');
          try{gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pma);texture=new S.GLTexture(gl,img);}finally{gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,oldPma);}
          newTextures.push(texture);
          const region=new S.TextureRegion();Object.assign(region,{texture,u:0,v:0,u2:1,v2:1,width:img.naturalWidth,height:img.naturalHeight,originalWidth:img.naturalWidth,originalHeight:img.naturalHeight,offsetX:0,offsetY:0,degrees:0});
          const attachment=info.original.copy();attachment.region=region;attachment.updateRegion();result.set(item.id,attachment);
        }
        replacements=result;rebuildView(lastTime);replacementTextures=newTextures;oldTextures.forEach(t=>t.dispose());
      }catch(e){replacements=previous;try{rebuildView(lastTime);}catch{e.fatal=true;}newTextures.forEach(t=>t.dispose());throw e;}
    }
    function skinNames(names,base){return Array.isArray(names)?[...new Set(names.filter(x=>typeof x==='string'&&!!x&&x!==base&&!!data.findSkin(x)))].slice(0,20):[];}
    const getSettings=()=>({action:selected,skin,extraSkins:[...extraSkins],debug});
    function applyView(settings,time){
      const action=data.findAnimation(settings.action),{duration,frames}=sampleTiming(action.duration);
      validateMeta({...meta,duration,frames});
      selected=settings.action;skin=settings.skin;extraSkins=settings.extraSkins;debug=settings.debug;
      Object.assign(meta,{duration,frames});rebuildView(Math.min(time,duration));
    }
    function updateView(settings,time=lastTime){
      const previous=getSettings(),oldTime=lastTime;
      try{applyView(settings,time);}catch(e){try{applyView(previous,oldTime);}catch{e.fatal=true;}throw e;}
    }
    function setSkins(names){updateView({...getSettings(),extraSkins:skinNames(names,skin)});}
    return {meta,resources,warnings:['Spine 4.2：支持组合现有 skins、普通 region attachment 图片替换；mesh、sequence、复杂物理不模拟。多个 atlas 的 PMA 以当前运行时为准。','镜头按当前动作及皮肤、替换结果的有限时间点估算范围，并在动作内固定；极短过渡或复杂曲线仍可能越界。骨架声明尺寸不是固定画布，截图为 720 × 720 预览分辨率。Atlas 和当前动态替换总纹理上限 32MP（不代表实际显存上限）。','Spine Runtime 使用独立许可，参见开源许可说明。'],
      displaySize:()=>({width:c.width,height:c.height}),getSettings,
      restoreSettings:s=>{const nextAction=typeof s?.action==='string'&&!!s.action&&data.findAnimation(s.action)?s.action:selected,nextSkin=typeof s?.skin==='string'&&!!s.skin&&data.findSkin(s.skin)?s.skin:skin;updateView({action:nextAction,skin:nextSkin,extraSkins:skinNames(s?.extraSkins,nextSkin),debug:s?.debug===true},0);},
      actions:data.animations.map(a=>a.name),skins:data.skins.map(a=>a.name),
      setAction:name=>{assert(typeof name==='string'&&!!name&&data.findAnimation(name),'未识别的 Spine 动作。');updateView({...getSettings(),action:name},0);},
      setSkin:name=>{assert(typeof name==='string'&&!!name&&data.findSkin(name),'未识别的 Spine 皮肤。');updateView({...getSettings(),skin:name,extraSkins:skinNames(extraSkins,name)});},setSkins,setDebug:value=>{debug=value;draw(lastTime);},
      replaceBatch,seek:async t=>draw(t),snapshot:()=>({canvas:c}),destroy:()=>{renderer.dispose();replacementTextures.forEach(t=>t.dispose());atlas.dispose();}};

  }catch(e){renderer?.dispose();textures.forEach(t=>t.dispose());throw e;}
}

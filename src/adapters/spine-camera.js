// Stable, bounded inspection framing. Spine coordinates are world units, not
// pixels; the actual raster capture is a separate fixed-size canvas.
const MAX_UNIFORM_INTERVALS=180, MAX_KEY_SAMPLES=120;

export function spineSampleTimes(duration,timelines=[]){
  const intervals=Math.min(MAX_UNIFORM_INTERVALS,Math.max(1,Math.ceil(duration*30)));
  const times=new Set(Array.from({length:intervals+1},(_,i)=>duration*i/intervals));
  // Include exact keys when practical, so brief attachment/translation changes
  // between regular 30 FPS inspection samples need not disappear from bounds.
  // Large actions use an evenly strided subset of keys; never sample unboundedly.
  const counts=timelines.map(t=>Math.max(0,t.getFrameCount()));
  const stride=Math.max(1,Math.ceil(counts.reduce((a,b)=>a+b,0)/MAX_KEY_SAMPLES));
  let seen=0;
  for(let i=0;i<timelines.length;i++){
    const timeline=timelines[i],step=timeline.getFrameEntries();
    if(!Number.isInteger(step)||step<1){seen+=counts[i];continue;}
    for(let n=(stride-seen%stride)%stride;n<counts[i];n+=stride){
      const time=timeline.frames[n*step];
      if(Number.isFinite(time)&&time>=0&&time<=duration)times.add(time);
    }
    seen+=counts[i];
  }
  return [...times].sort((a,b)=>a-b);
}

function usableBounds(bounds){
  if(!bounds)return false;
  const {x,y,width,height}=bounds;
  return [x,y,width,height,x+width,y+height].every(Number.isFinite)&&width>=0&&height>=0&&(width>0||height>0);
}

export function spineCameraFor(duration,timelines,sampleBounds,fallback){
  const times=spineSampleTimes(duration,timelines);
  let left=Infinity,bottom=Infinity,right=-Infinity,top=-Infinity;
  for(const time of times){
    const bounds=sampleBounds(time);
    // Skeleton.getBounds yields Infinity / -Infinity for an empty pose.
    if(!usableBounds(bounds))continue;
    left=Math.min(left,bounds.x);bottom=Math.min(bottom,bounds.y);
    right=Math.max(right,bounds.x+bounds.width);top=Math.max(top,bounds.y+bounds.height);
  }
  if(!Number.isFinite(left)){
    const b=usableBounds(fallback)?fallback:{x:-50,y:-50,width:100,height:100};
    left=b.x;bottom=b.y;right=b.x+b.width;top=b.y+b.height;
  }
  const width=right-left,height=top-bottom;
  const extent=Math.max(width,height,100)*1.35;
  const x=left+width/2,y=bottom+height/2;
  if(![extent,x,y].every(Number.isFinite)||extent>1e9||Math.abs(x)>1e9||Math.abs(y)>1e9)throw new Error('Spine 动作坐标范围异常，无法建立稳定预览镜头。');
  return {x,y,extent,samples:times.length};
}

import {assert} from './core.js';
export const MAX_COMPARE_PIXELS=8*1024*1024;
function blobDataURL(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('无法读取本地图片。'));reader.readAsDataURL(blob);});}
export async function snapshotCanvas(snapshot,meta,limit=60*1024*1024){
  const width=snapshot.canvas?.width||meta.width,height=snapshot.canvas?.height||meta.height;
  assert(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width*height<=limit,'截图像素超过预算，请缩小源素材。');
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');assert(ctx,'无法创建截图画布。');
  if(snapshot.canvas){ctx.drawImage(snapshot.canvas,0,0);return canvas;}
  assert(snapshot.svg,'当前播放器未提供可导出的画布。');
  const svg=snapshot.svg.cloneNode(true);svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
  // Blob-backed Lottie image layers need inline data in a standalone SVG image.
  for(const node of svg.querySelectorAll('image')){
    const href=node.getAttribute('href')||node.getAttributeNS('http://www.w3.org/1999/xlink','href');
    if(!href||href.startsWith('data:'))continue;
    assert(href.startsWith('blob:'),'截图包含外部图片，无法保证本地捕获。');
    const res=await fetch(href);assert(res.ok,'无法读取本地图片。');
    const data=await blobDataURL(await res.blob());node.setAttribute('href',data);node.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',data);
  }
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
  try{const img=new Image();img.src=url;await img.decode();ctx.drawImage(img,0,0,width,height);return canvas;}
  finally{URL.revokeObjectURL(url);}
}

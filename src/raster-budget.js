import {assert} from './core.js';
export const MAX_RASTER_PIXELS=16*1024*1024;
export const MAX_TEXTURE_PIXELS=32*1024*1024;
const HEADER_BYTES=2*1024*1024;
const text=(a,i,n)=>String.fromCharCode(...a.subarray(i,i+n));
const u24=(a,i)=>a[i]|a[i+1]<<8|a[i+2]<<16;
const be16=(a,i)=>(a[i]<<8)|a[i+1];
const le16=(a,i)=>a[i]|a[i+1]<<8;
export function rasterDimensions(data){
  const a=data instanceof Uint8Array?data:new Uint8Array(data),dv=new DataView(a.buffer,a.byteOffset,a.byteLength);
  let width,height,format;
  if(a.length>=24&&a[0]===137&&text(a,1,3)==='PNG'&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10&&text(a,12,4)==='IHDR'){
    width=dv.getUint32(16);height=dv.getUint32(20);format='PNG';
  }else if(a.length>=10&&['GIF87a','GIF89a'].includes(text(a,0,6))){
    width=le16(a,6);height=le16(a,8);format='GIF';
  }else if(a.length>=25&&text(a,0,4)==='RIFF'&&text(a,8,4)==='WEBP'){
    const tag=text(a,12,4);format='WebP';
    if(tag==='VP8X'&&a.length>=30){width=1+u24(a,24);height=1+u24(a,27);}
    else if(tag==='VP8 '&&a.length>=30&&a[23]===157&&a[24]===1&&a[25]===42){width=le16(a,26)&0x3fff;height=le16(a,28)&0x3fff;}
    else if(tag==='VP8L'&&a[20]===47){const bits=dv.getUint32(21,true);width=1+(bits&0x3fff);height=1+((bits>>>14)&0x3fff);}
  }else if(a.length>=4&&a[0]===255&&a[1]===216){
    format='JPEG';let p=2;
    const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
    while(p+4<=a.length&&a[p]===255){
      while(a[p]===255)p++;
      const marker=a[p++];if(marker===0xd9||marker===0xda)break;
      if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue;
      if(p+2>a.length)break;const length=be16(a,p);if(length<2||p+length>a.length)break;
      if(sof.has(marker)&&length>=8){height=be16(a,p+3);width=be16(a,p+5);break;}
      p+=length;
    }
  }
  assert(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0,'无法读取图片头部尺寸，或图片编码不受支持。');
  return {width,height,format};
}
export function assertRasterDimensions(data){
  const size=rasterDimensions(data);
  assert(size.width<=8192&&size.height<=8192&&size.width*size.height<=MAX_RASTER_PIXELS,'单张图片超过 16MP / 8192px 解码预算。');
  return size;
}
export async function assertRasterBlob(blob){return assertRasterDimensions(new Uint8Array(await blob.slice(0,HEADER_BYTES).arrayBuffer()));}
export function assertRasterDataURL(url){
  const data=url.slice(url.indexOf(',')+1, url.indexOf(',')+1+Math.ceil(HEADER_BYTES/3)*4);
  return assertRasterDimensions(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
}

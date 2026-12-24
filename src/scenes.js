// Original generic mockups; these are alignment guides, not screenshots of a particular app.
export function sceneMockup(kind){
  const seats=Array.from({length:8},(_,i)=>{
    const x=58+(i%4)*81,y=205+Math.floor(i/4)*92;
    return `<g transform="translate(${x} ${y})"><circle r="25" fill="#41445b" stroke="#777eaa" stroke-width="1"/><circle cy="-5" r="8" fill="#abb5d2"/><path d="M-13 13Q-13 1 0 1Q13 1 13 13" fill="#abb5d2"/><circle cx="21" cy="17" r="5" fill="#79c6a3" stroke="#242835"/><text y="41" text-anchor="middle" font-size="10" fill="#c5c9d8">麦位 ${i+1}</text></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="640" viewBox="0 0 360 640" aria-hidden="true">
    <defs><linearGradient id="ms-mock-bg" x2="0" y2="1"><stop stop-color="#343449"/><stop offset="1" stop-color="#1c2431"/></linearGradient></defs>
    <rect width="360" height="640" rx="18" fill="url(#ms-mock-bg)"/>
    <path d="M0 28H360M0 610H360" stroke="#aab1d2" stroke-dasharray="5 5" opacity=".5"/>
    <text x="16" y="19" fill="#d7dce9" font-size="11">9:41</text><text x="344" y="19" text-anchor="end" fill="#d7dce9" font-size="11">▰ ▰ 100%</text>
    <rect x="12" y="39" width="336" height="50" rx="12" fill="#202433" stroke="#4a5369"/>
    <circle cx="36" cy="64" r="15" fill="#7765ad"/><text x="36" y="68" text-anchor="middle" font-size="10" fill="white">主播</text>
    <text x="58" y="59" font-size="12" fill="#f2f3f9">${kind==='room'?'语聊房 · 8 麦位':'直播间 · 主播视图'}</text><text x="58" y="75" font-size="9" fill="#9ba6be">房间 ID · 示例 123456</text>
    <rect x="282" y="51" width="54" height="26" rx="13" fill="#6755a3"/><text x="309" y="68" text-anchor="middle" font-size="10" fill="#fff">关注</text>
    ${kind==='room'?`<circle cx="180" cy="135" r="29" fill="#515278" stroke="#b39ae7" stroke-width="2"/><text x="180" y="139" text-anchor="middle" fill="#ece5ff" font-size="11">主持</text>${seats}`:`<rect x="15" y="103" width="330" height="286" rx="13" fill="#2b3446" stroke="#58627a"/><circle cx="181" cy="192" r="50" fill="#4b526d"/><path d="M90 370Q90 243 181 243Q270 243 270 370" fill="#4b526d"/><text x="180" y="110" text-anchor="middle" font-size="9" fill="#a9b4cb">直播画面区域</text>`}
    <g font-size="11" fill="#cbd1df"><rect x="13" y="423" width="220" height="25" rx="7" fill="#202433"/><text x="23" y="440">系统：欢迎加入房间</text><rect x="13" y="455" width="250" height="25" rx="7" fill="#202433"/><text x="23" y="472">用户 A：这个礼物效果不错</text><rect x="13" y="487" width="190" height="25" rx="7" fill="#202433"/><text x="23" y="504">用户 B：送出 × 1</text></g>
    <rect x="12" y="551" width="336" height="47" rx="13" fill="#202433" stroke="#4a5369"/><rect x="22" y="561" width="177" height="27" rx="12" fill="#343b4d"/><text x="35" y="578" font-size="10" fill="#aab4ca">说点什么…</text>
    <g fill="#7563af"><circle cx="225" cy="575" r="14"/><circle cx="267" cy="575" r="14"/><circle cx="309" cy="575" r="14"/></g><g fill="white" font-size="10" text-anchor="middle"><text x="225" y="579">麦</text><text x="267" y="579">礼</text><text x="309" y="579">更多</text></g>
    <rect x="134" y="623" width="92" height="4" rx="2" fill="#c5cbd8"/><rect x="1" y="1" width="358" height="638" rx="17" fill="none" stroke="#7f8ba3" stroke-width="1"/>
  </svg>`;
}
export function deviceOverlay(notch,width,height){
  if(!notch||!width||!height)return '';
  const topY=notch==='classic'?Math.round(height*0.035):Math.round(height*0.055);
  const bottomY=notch==='classic'?height:Math.round(height*0.965);
  const islandW=Math.round(width*0.28),islandH=Math.round(width*0.075),islandR=Math.round(islandH/2);
  const holeR=Math.round(width*0.022),homeW=Math.round(width*0.34),homeH=Math.max(4,Math.round(width*0.011));
  const stroke=Math.max(1,Math.round(width/400)),fs=Math.max(11,Math.round(width*0.032));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <line x1="0" y1="${topY}" x2="${width}" y2="${topY}" stroke="#9b8cae" stroke-width="${stroke}" stroke-dasharray="${stroke*4} ${stroke*4}" opacity="0.55"/>
    <text x="${Math.round(width*0.06)}" y="${Math.round(topY*0.64)}" fill="#d7dce9" font-size="${fs}" font-family="system-ui,sans-serif" opacity="0.72">9:41</text>
    <text x="${Math.round(width*0.94)}" y="${Math.round(topY*0.64)}" text-anchor="end" fill="#d7dce9" font-size="${fs}" font-family="system-ui,sans-serif" opacity="0.72">5G 100%</text>
    ${notch==='island'?`<rect x="${Math.round((width-islandW)/2)}" y="${Math.round(height*0.013)}" width="${islandW}" height="${islandH}" rx="${islandR}" fill="#14161f" fill-opacity="0.78" stroke="#ffffff" stroke-opacity="0.22" stroke-width="${stroke}"/>`:''}
    ${notch==='hole'?`<circle cx="${Math.round(width/2)}" cy="${Math.round(height*0.026)}" r="${holeR}" fill="#14161f" fill-opacity="0.78" stroke="#ffffff" stroke-opacity="0.22" stroke-width="${stroke}"/>`:''}
    ${notch!=='classic'?`<line x1="0" y1="${bottomY}" x2="${width}" y2="${bottomY}" stroke="#9b8cae" stroke-width="${stroke}" stroke-dasharray="${stroke*4} ${stroke*4}" opacity="0.45"/><rect x="${Math.round((width-homeW)/2)}" y="${Math.round(height*0.98)}" width="${homeW}" height="${homeH}" rx="${Math.round(homeH/2)}" fill="#c5cbd8" fill-opacity="0.65"/>`:''}
  </svg>`;
}

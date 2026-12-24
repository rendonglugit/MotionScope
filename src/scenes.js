// Generic, original alignment templates. ViewBox adapts to the selected portrait
// display; system chrome is drawn once by the device overlay, not by the mock app.
export function sceneMockup(kind,width=360,height=640){
  const vh=Math.max(640,Math.min(1600,Math.round(360*height/Math.max(1,width))));
  const y=n=>Math.round(n*vh/640);
  const seats=Array.from({length:8},(_,i)=>{
    const x=58+(i%4)*81,cy=y(205+Math.floor(i/4)*92);
    return `<g transform="translate(${x} ${cy})"><circle r="25" fill="#41445b" stroke="#777eaa" stroke-width="1"/><circle cy="-5" r="8" fill="#abb5d2"/><path d="M-13 13Q-13 1 0 1Q13 1 13 13" fill="#abb5d2"/><circle cx="21" cy="17" r="5" fill="#79c6a3" stroke="#242835"/><text y="41" text-anchor="middle" font-size="10" fill="#c5c9d8">麦位 ${i+1}</text></g>`;
  }).join('');
  const group=(ty,body)=>`<g transform="translate(0 ${y(ty)})">${body}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 ${vh}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="ms-mock-bg" x2="0" y2="1"><stop stop-color="#38394a"/><stop offset="1" stop-color="#17212d"/></linearGradient></defs>
    <rect width="360" height="${vh}" fill="url(#ms-mock-bg)"/>
    ${group(39,`<rect x="12" y="0" width="336" height="50" rx="12" fill="#202433" stroke="#4a5369"/>
      <circle cx="36" cy="25" r="15" fill="#7765ad"/><text x="36" y="29" text-anchor="middle" font-size="10" fill="white">主播</text>
      <text x="58" y="20" font-size="12" fill="#f2f3f9">${kind==='room'?'语聊房 · 8 麦位':'直播间 · 主播视图'}</text><text x="58" y="36" font-size="9" fill="#9ba6be">房间 ID · 示例 123456</text>
      <rect x="282" y="12" width="54" height="26" rx="13" fill="#6755a3"/><text x="309" y="29" text-anchor="middle" font-size="10" fill="#fff">关注</text>`)}
    ${kind==='room'?`<circle cx="180" cy="${y(135)}" r="29" fill="#515278" stroke="#b39ae7" stroke-width="2"/><text x="180" y="${y(135)+4}" text-anchor="middle" fill="#ece5ff" font-size="11">主持</text>${seats}`:`<rect x="15" y="${y(103)}" width="330" height="${y(389)-y(103)}" rx="13" fill="#2b3446" stroke="#58627a"/><circle cx="181" cy="${y(192)}" r="50" fill="#4b526d"/><path d="M90 ${y(370)}Q90 ${y(243)} 181 ${y(243)}Q270 ${y(243)} 270 ${y(370)}" fill="#4b526d"/><text x="180" y="${y(110)}" text-anchor="middle" font-size="9" fill="#a9b4cb">直播画面区域</text>`}
    <g font-size="11" fill="#cbd1df">
      ${group(423,'<rect x="13" width="220" height="25" rx="7" fill="#202433"/><text x="23" y="17">系统：欢迎加入房间</text>')}
      ${group(455,'<rect x="13" width="250" height="25" rx="7" fill="#202433"/><text x="23" y="17">用户 A：这个礼物效果不错</text>')}
      ${group(487,'<rect x="13" width="190" height="25" rx="7" fill="#202433"/><text x="23" y="17">用户 B：送出 × 1</text>')}
    </g>
    ${group(551,`<rect x="12" width="336" height="47" rx="13" fill="#202433" stroke="#4a5369"/><rect x="22" y="10" width="177" height="27" rx="12" fill="#343b4d"/><text x="35" y="27" font-size="10" fill="#aab4ca">说点什么…</text>
      <g fill="#7563af"><circle cx="225" cy="24" r="14"/><circle cx="267" cy="24" r="14"/><circle cx="309" cy="24" r="14"/></g><g fill="white" font-size="10" text-anchor="middle"><text x="225" y="28">麦</text><text x="267" y="28">礼</text><text x="309" y="28">更多</text></g>`)}
  </svg>`;
}
export function deviceOverlay(notch,width,height,{light=false}={}){
  if(!notch||!width||!height)return '';
  const topY=notch==='classic'?Math.round(height*.035):Math.round(height*.055);
  const bottomY=notch==='classic'?height:Math.round(height*.965);
  const islandW=Math.round(width*.28),islandH=Math.round(width*.075),islandR=Math.round(islandH/2);
  const holeR=Math.round(width*.022),homeW=Math.round(width*.34),homeH=Math.max(4,Math.round(width*.011));
  const stroke=Math.max(1,Math.round(width/400)),fs=Math.max(11,Math.round(width*.032)),ink=light?'#263342':'#d7dce9';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <line x1="0" y1="${topY}" x2="${width}" y2="${topY}" stroke="#9b8cae" stroke-width="${stroke}" stroke-dasharray="${stroke*4} ${stroke*4}" opacity=".55"/>
    <text x="${Math.round(width*.06)}" y="${Math.round(topY*.64)}" fill="${ink}" font-size="${fs}" font-family="system-ui,sans-serif" opacity=".85">9:41</text>
    <text x="${Math.round(width*.94)}" y="${Math.round(topY*.64)}" text-anchor="end" fill="${ink}" font-size="${fs}" font-family="system-ui,sans-serif" opacity=".85">5G 100%</text>
    ${notch==='island'?`<rect x="${Math.round((width-islandW)/2)}" y="${Math.round(height*.013)}" width="${islandW}" height="${islandH}" rx="${islandR}" fill="#14161f" fill-opacity=".78" stroke="#ffffff" stroke-opacity=".22" stroke-width="${stroke}"/>`:''}
    ${notch==='hole'?`<circle cx="${Math.round(width/2)}" cy="${Math.round(height*.026)}" r="${holeR}" fill="#14161f" fill-opacity=".78" stroke="#ffffff" stroke-opacity=".22" stroke-width="${stroke}"/>`:''}
    ${notch!=='classic'?`<line x1="0" y1="${bottomY}" x2="${width}" y2="${bottomY}" stroke="#9b8cae" stroke-width="${stroke}" stroke-dasharray="${stroke*4} ${stroke*4}" opacity=".45"/><rect x="${Math.round((width-homeW)/2)}" y="${Math.round(height*.98)}" width="${homeW}" height="${homeH}" rx="${Math.round(homeH/2)}" fill="${ink}" fill-opacity=".65"/>`:''}
  </svg>`;
}

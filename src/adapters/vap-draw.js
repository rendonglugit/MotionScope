// VAP coordinate and blend layout follow Tencent VAP (MIT); no frame scheduler is started here.
// The number of distinct images is independent of the number of occurrences on each frame.
// Pack each occurrence into three vec4 uniform rows (destination, mask, texture index).
export const VAP_OVERLAY_STRIDE = 12;

export function maxVapOverlays(config) {
  return (config.frame || []).reduce((max, frame) => Math.max(max, frame.obj?.length || 0), 0);
}

export function validateVapGpuBudget(gl, textureCount, overlayCount) {
  const samplers = textureCount + 1; // texture unit 0 is the RGB/alpha/mask video
  const maxSamplers = Math.min(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS), gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS));
  if (samplers > maxSamplers) throw new Error(`VAP 需要 ${samplers} 个纹理单元，当前设备仅支持 ${maxSamplers} 个，无法完整绘制。`);
  const uniformRows = overlayCount * 3 + samplers;
  const maxRows = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS);
  if (uniformRows > maxRows) throw new Error(`VAP 单帧最多 ${overlayCount} 个融合项，需要 ${uniformRows} 个片元 uniform 行，当前设备仅支持 ${maxRows} 个，无法完整绘制。`);
}

// Adapted from Tencent VAP's MIT-marked WebglRenderVap.initFragmentShader.
// Constant sampler references keep WebGL 1 sampler indexing portable.
export function vapFragmentSource(textureCount, overlayCount) {
  if (overlayCount && !textureCount) throw new Error('VAP 融合帧缺少纹理，无法完整绘制。');
  const samplers = [];
  const select = [];
  for (let i = 1; i <= textureCount; i++) {
    samplers.push(`uniform sampler2D u_image${i};`);
    select.push(`if (ndx == ${i}) return texture2D(u_image${i}, uv);`);
  }
  const uniforms = overlayCount ? `
    ${samplers.join('\n')}
    uniform vec4 image_pos[${overlayCount * 3}];
    vec4 getSampleFromArray(int ndx, vec2 uv) {
      ${select.join('\n')}
      return vec4(0.0);
    }` : '';
  const overlays = overlayCount ? `
    for (int i = 0; i < ${overlayCount * 3}; i += 3) {
      int srcIndex = int(image_pos[i + 2].x);
      if (srcIndex > 0) {
        vec4 dst = image_pos[i];
        vec4 mask = image_pos[i + 1];
        if (v_texcoord.s > dst.x && v_texcoord.s < dst.y &&
            v_texcoord.t > dst.z && v_texcoord.t < dst.w) {
          vec2 uv = vec2((v_texcoord.s - dst.x) / (dst.y - dst.x),
                         (v_texcoord.t - dst.z) / (dst.w - dst.z));
          vec2 maskUV = vec2(mask.x + uv.s * (mask.y - mask.x),
                             mask.z + uv.t * (mask.w - mask.z));
          vec4 srcColor = getSampleFromArray(srcIndex, uv);
          srcColor.a *= texture2D(u_image_video, maskUV).r;
          bgColor = vec4(srcColor.rgb * srcColor.a, srcColor.a) + (1.0 - srcColor.a) * bgColor;
        }
      }
    }` : '';
  return `
    precision mediump float;
    varying vec2 v_texcoord;
    varying vec2 v_alpha_texCoord;
    uniform sampler2D u_image_video;
    ${uniforms}
    void main(void) {
      vec4 bgColor = vec4(texture2D(u_image_video, v_texcoord).rgb, texture2D(u_image_video, v_alpha_texCoord).r);
      ${overlays}
      gl_FragColor = bgColor;
    }`;
}

export function createVapDraw(player) {
  const {gl, vapFrameParser: parser, program, video, options} = player;
  const {videoW, videoH, rgbFrame} = parser.config.info;
  const count = maxVapOverlays(parser.config);
  const positions = new Float32Array(count * VAP_OVERLAY_STRIDE);
  const location = count ? gl.getUniformLocation(program, 'image_pos[0]') : null;
  if (count && location === null) throw new Error('VAP 融合着色器缺少位置 uniform，无法完整绘制。');
  const frames = new Map((parser.config.frame || []).map(frame => [frame.i, frame]));
  // Fail instead of silently dropping overlays if the upstream parser couldn't create a referenced texture.
  for (const frame of frames.values()) for (const item of frame.obj || []) {
    if (!Object.hasOwn(parser.textureMap, item.srcId) || !Number.isInteger(parser.textureMap[item.srcId]) || parser.textureMap[item.srcId] <= 0) {
      throw new Error(`VAP 融合项缺少纹理：${item.srcId}，无法完整绘制。`);
    }
  }
  function coords(offset, x, y, width, height) {
    positions[offset] = x / videoW;
    positions[offset + 1] = (x + width) / videoW;
    positions[offset + 2] = (videoH - y - height) / videoH;
    positions[offset + 3] = (videoH - y) / videoH;
  }
  return mediaTime => {
    const index = Math.max(0, Math.min(parser.config.info.f - 1, Math.floor(mediaTime * options.fps + 1e-4)));
    positions.fill(0); // Frames without overlays must clear uniforms from the prior frame.
    let offset = 0;
    for (const item of frames.get(index)?.obj || []) {
      const texture = parser.textureMap[item.srcId];
      if (!Number.isInteger(texture) || texture <= 0 || offset + VAP_OVERLAY_STRIDE > positions.length) throw new Error('VAP 融合项超出完整绘制范围。');
      const [x,y,w,h] = item.frame;
      coords(offset, x + rgbFrame[0], y + rgbFrame[1], w, h);
      coords(offset + 4, ...item.mFrame);
      positions[offset + 8] = texture;
      offset += VAP_OVERLAY_STRIDE;
    }
    if (location !== null) gl.uniform4fv(location, positions);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, player.videoTexture);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

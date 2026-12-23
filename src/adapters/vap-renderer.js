// Tencent VAP's MIT-licensed GL setup is reused; its 60 Hz modulo loop is disabled.
import WebglRenderVap from 'video-animation-player/src/webgl-render-vap.ts';
import {maxVapOverlays,validateVapGpuBudget,vapFragmentSource} from './vap-draw.js';

export class InspectionVap extends WebglRenderVap {
  requestAnimFunc() { return () => 0; }
  onplaying() {} // The adapter's decoded-video-frame driver is the sole render owner.

  initFragmentShader(gl, textureCount) {
    try {
      const overlayCount = maxVapOverlays(this.vapFrameParser.config);
      validateVapGpuBudget(gl, textureCount, overlayCount);
      const shader = gl.createShader(gl.FRAGMENT_SHADER);
      if (!shader) throw new Error('VAP 无法创建片元着色器。');
      gl.shaderSource(shader, vapFragmentSource(textureCount, overlayCount));
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(`VAP 融合着色器编译失败：${message || '当前设备不兼容'}`);
      }
      return shader;
    } catch (error) {
      // The upstream initWebGL hasn't installed its GL fields yet. Release the abandoned canvas/context.
      gl.canvas?.remove?.();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      throw error;
    }
  }

  initWebGL() {
    try {
      const gl = super.initWebGL();
      if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
        throw new Error(`VAP 融合着色器链接失败：${gl.getProgramInfoLog(this.program) || '当前设备不兼容'}`);
      }
      return gl;
    } catch (error) {
      // The upstream play() catches async init exceptions; surface them through the adapter.
      this.initializationError = error;
      throw error;
    }
  }
}

export {createVapDraw} from './vap-draw.js';

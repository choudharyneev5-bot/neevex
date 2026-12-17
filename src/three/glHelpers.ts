import * as THREE from 'three';

export function detectSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return false;
    const unmasked = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(unmasked);
  } catch {
    return false;
  }
}

export function afterDraw(renderer: THREE.WebGLRenderer, callback: () => void): void {
  const gl = renderer.getContext();
  if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (sync) {
      const deadline = performance.now() + 80;
      const poll = () => {
        const status = gl.clientWaitSync(sync, 0, 0);
        if (
          status === gl.ALREADY_SIGNALED ||
          status === gl.CONDITION_SATISFIED ||
          performance.now() >= deadline
        ) {
          gl.deleteSync(sync);
          callback();
        } else {
          setTimeout(poll, 1);
        }
      };
      setTimeout(poll, 0);
      return;
    }
  }
  requestAnimationFrame(callback);
}

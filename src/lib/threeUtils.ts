import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

/**
 * Detect software WebGL rasterizers (SwiftShader, llvmpipe, etc.)
 * from the GPU renderer string so rendering cost stays smooth on headless
 * or non-accelerated devices without altering scene content or layout.
 */
export function detectSoftwareWebGl(): boolean {
  return probeWebGl().software;
}

let cachedLowEnd: boolean | null = null;

/**
 * Detects low-end phones, constrained CPUs/RAM, or software WebGL renderers
 * so Three.js scenes drop multi-pass effects (transmission, shadows, LTC area
 * lights) and high DPR without removing visual identity.
 */
export function isLowEndDevice(): boolean {
  if (cachedLowEnd !== null) return cachedLowEnd;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  if (detectSoftwareWebGl()) {
    cachedLowEnd = true;
    return true;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory;
  const cores = nav.hardwareConcurrency || 0;
  const isMobile = window.matchMedia?.('(max-width: 767px)').matches ?? false;
  const saveData = Boolean(
    (nav as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  );
  cachedLowEnd =
    saveData ||
    (typeof mem === 'number' && mem <= 4) ||
    (cores > 0 && cores <= 2) ||
    (isMobile && cores > 0 && cores <= 4);
  return cachedLowEnd;
}

export function scheduleSceneInit(cb: () => void): () => void {
  let cancelled = false;
  // Wait one frame so headline/nav paint immediately, then start WebGL without an idle stall
  const rafId = requestAnimationFrame(() => {
    if (!cancelled) cb();
  });
  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
  };
}

/**
 * Generates a lightweight 256x128 procedural studio softbox environment map
 * with warm champagne-gold and cool silver key strips. Avoids the expensive
 * 6-face RoomEnvironment scene render on startup while preserving realistic
 * metallic reflections across all PBR materials.
 */
export function createStudioEnvMap(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#463e34');
  base.addColorStop(0.28, '#1e1e23');
  base.addColorStop(0.54, '#111115');
  base.addColorStop(0.76, '#1a1714');
  base.addColorStop(1, '#31291f');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const drawSoftbox = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    inner: string,
    mid: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1);
    g.addColorStop(0, inner);
    g.addColorStop(0.42, mid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Overhead warm white studio softbox for crisp bevel highlights
  drawSoftbox(width * 0.5, height * 0.14, 150, 40, 'rgba(255,248,236,1)', 'rgba(222,198,156,0.52)');
  // Right key champagne-gold strip light
  drawSoftbox(width * 0.78, height * 0.4, 62, 82, 'rgba(244,216,164,0.96)', 'rgba(197,164,109,0.42)');
  // Left cool silver rim strip for strong editorial contrast
  drawSoftbox(width * 0.2, height * 0.44, 54, 78, 'rgba(224,236,252,0.92)', 'rgba(146,170,202,0.34)');
  // Thin crisp overhead hairline strip for glass sheen
  ctx.fillStyle = 'rgba(255,245,228,0.65)';
  ctx.fillRect(width * 0.28, height * 0.26, width * 0.44, 6);
  // Subtle warm floor bounce kicker
  drawSoftbox(width * 0.5, height * 0.78, 130, 26, 'rgba(197,164,109,0.6)', 'rgba(197,164,109,0.16)');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

let cachedWebGlAvailable: boolean | null = null;

function probeWebGl(): { available: boolean; software: boolean } {
  if (cachedWebGlAvailable !== null && cachedSoftwareGl !== null) {
    return { available: cachedWebGlAvailable, software: cachedSoftwareGl };
  }
  if (typeof document === 'undefined') {
    cachedWebGlAvailable = false;
    cachedSoftwareGl = true;
    return { available: false, software: true };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedWebGlAvailable = false;
      cachedSoftwareGl = true;
      return { available: false, software: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedWebGlAvailable = true;
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { available: true, software: cachedSoftwareGl };
  } catch {
    cachedWebGlAvailable = false;
    cachedSoftwareGl = true;
    return { available: false, software: true };
  }
}

export function isWebGlAvailable(): boolean {
  return probeWebGl().available;
}

export interface AfterDrawHandle {
  timerId: number | null;
}

export function clearAfterDraw(handle: AfterDrawHandle): void {
  if (handle.timerId !== null) {
    window.clearTimeout(handle.timerId);
    handle.timerId = null;
  }
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  handle: AfterDrawHandle
): void {
  clearAfterDraw(handle);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    handle.timerId = window.setTimeout(() => {
      handle.timerId = null;
      cb();
    }, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
    if (state === gl.UNSIGNALED) {
      handle.timerId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      handle.timerId = window.setTimeout(() => {
        handle.timerId = null;
        cb();
      }, 80);
    }
  };
  handle.timerId = window.setTimeout(poll, 5);
}

export function createBrushedMetalMaps(maxAnisotropy: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y++) {
    const v = 110 + Math.floor(rand() * 38);
    const rv = 48 + Math.floor(rand() * 54);
    const rowOffset = y * size * 4;
    for (let x = 0; x < size; x++) {
      const i = rowOffset + x * 4;
      bImg.data[i] = v;
      bImg.data[i + 1] = v;
      bImg.data[i + 2] = v;
      bImg.data[i + 3] = 255;

      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { bumpMap, roughnessMap };
}

export function createKnurledRingMap(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#242424';
  ctx.fillRect(0, 0, width, height);

  const ribs = 64;
  const step = width / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step;
    const grad = ctx.createLinearGradient(x, 0, x + step, 0);
    grad.addColorStop(0, '#101010');
    grad.addColorStop(0.5, '#d8d8d8');
    grad.addColorStop(1, '#101010');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 12, step, height - 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createColorWheelDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141416';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#C5A46D';
  ctx.fillRect(0, 10, width, 2);
  ctx.fillRect(0, height - 12, width, 2);

  // Subtle tonal/grading dial graduation marks (no camera T-stops!)
  const stops = ['SHADOW', 'MID', 'HIGH', 'LIFT', 'GAMMA', 'GAIN', 'TINT', 'TONE'];
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * width;
    const isMajor = i % 8 === 0;
    ctx.fillStyle = isMajor ? '#C5A46D' : 'rgba(245,245,245,0.34)';
    const h = isMajor ? 24 : 11;
    ctx.fillRect(x - 1, height - 18 - h, 2, h);

    if (isMajor) {
      const label = stops[(i / 8) % stops.length];
      ctx.fillStyle = 'rgba(245,245,245,0.82)';
      ctx.fillText(label, x + 2, 48);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createEditingMonitorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 576;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian workspace backdrop
  ctx.fillStyle = '#0B0B0D';
  ctx.fillRect(0, 0, width, height);

  // Top viewer canvas area
  const viewerX = 36;
  const viewerY = 30;
  const viewerW = 668;
  const viewerH = 342;
  const viewerGrad = ctx.createLinearGradient(viewerX, viewerY, viewerX + viewerW, viewerY + viewerH);
  viewerGrad.addColorStop(0, '#181512');
  viewerGrad.addColorStop(0.5, '#251F19');
  viewerGrad.addColorStop(1, '#0F0F12');
  ctx.fillStyle = viewerGrad;
  ctx.fillRect(viewerX, viewerY, viewerW, viewerH);

  // Subtle warm cinema light glow inside preview frame
  const glow = ctx.createRadialGradient(
    viewerX + viewerW * 0.56,
    viewerY + viewerH * 0.45,
    18,
    viewerX + viewerW * 0.56,
    viewerY + viewerH * 0.45,
    240
  );
  glow.addColorStop(0, 'rgba(197, 164, 109, 0.45)');
  glow.addColorStop(0.55, 'rgba(197, 164, 109, 0.1)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(viewerX, viewerY, viewerW, viewerH);

  // Clean subtle framing hairline
  ctx.strokeStyle = 'rgba(245, 245, 245, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(viewerX, viewerY, viewerW, viewerH);

  // Wordmark centered gracefully inside preview monitor
  ctx.fillStyle = 'rgba(245, 245, 245, 0.84)';
  ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KUNTAL VISUALS', viewerX + viewerW / 2, viewerY + viewerH / 2 - 8);
  ctx.fillStyle = '#C5A46D';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('COLOR & EDIT SUITE', viewerX + viewerW / 2, viewerY + viewerH / 2 + 26);

  // Right side: Minimalist 3 Color Grading Wheels + Tone Curve
  const panelX = 728;
  const panelW = 260;
  ctx.fillStyle = '#121215';
  ctx.fillRect(panelX, viewerY, panelW, viewerH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.strokeRect(panelX, viewerY, panelW, viewerH);

  // Three sleek color wheels (Lift / Gamma / Gain)
  const wheelY = 98;
  const wheelCenters = [panelX + 52, panelX + 130, panelX + 208];
  const wheelColors = ['#586F8E', '#C5A46D', '#E8D5B2'];
  wheelCenters.forEach((cx, i) => {
    const r = 28;
    ctx.beginPath();
    ctx.arc(cx, wheelY, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1C1C20';
    ctx.fill();
    ctx.strokeStyle = wheelColors[i];
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + (i - 1) * 6, wheelY + (i === 1 ? -4 : 3), 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F5F5F5';
    ctx.fill();
  });

  // Clean S-curve color grading graph
  const graphX = panelX + 24;
  const graphY = 172;
  const graphW = panelW - 48;
  const graphH = 160;
  ctx.fillStyle = '#09090B';
  ctx.fillRect(graphX, graphY, graphW, graphH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.strokeRect(graphX, graphY, graphW, graphH);

  // Diagonal reference line
  ctx.beginPath();
  ctx.moveTo(graphX, graphY + graphH);
  ctx.lineTo(graphX + graphW, graphY);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();

  // Golden S-curve
  ctx.beginPath();
  ctx.moveTo(graphX, graphY + graphH);
  ctx.bezierCurveTo(
    graphX + graphW * 0.32,
    graphY + graphH * 0.92,
    graphX + graphW * 0.65,
    graphY + graphH * 0.1,
    graphX + graphW,
    graphY
  );
  ctx.strokeStyle = '#C5A46D';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bottom: Multi-track Non-Linear Editing Timeline
  const tlX = 36;
  const tlY = 398;
  const tlW = width - 72;
  const tlH = 148;
  ctx.fillStyle = '#111114';
  ctx.fillRect(tlX, tlY, tlW, tlH);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.strokeRect(tlX, tlY, tlW, tlH);

  // Time ruler ticks
  for (let x = tlX + 16; x < tlX + tlW - 12; x += 28) {
    const major = ((x - tlX - 16) / 28) % 4 === 0;
    ctx.fillStyle = major ? 'rgba(197, 164, 109, 0.7)' : 'rgba(255,255,255,0.18)';
    ctx.fillRect(x, tlY + 8, 1.5, major ? 12 : 6);
  }

  // Video & Color Layer Tracks
  const tracks = [
    { y: tlY + 32, h: 22, clips: [[18, 175, '#C5A46D'], [200, 140, '#8A7149'], [348, 220, '#C5A46D'], [576, 165, '#9F8559'], [750, 176, '#D7BE91']] },
    { y: tlY + 62, h: 22, clips: [[64, 210, '#2F333B'], [282, 160, '#3C404A'], [452, 240, '#2A2E36'], [700, 212, '#3C404A']] },
    { y: tlY + 94, h: 16, clips: [[18, 380, '#443B2B'], [406, 260, '#4D4230'], [674, 252, '#3A3226']] },
    { y: tlY + 118, h: 16, clips: [[18, 908, '#212936']] },
  ] as const;

  tracks.forEach((track) => {
    track.clips.forEach(([ox, cw, color]) => {
      ctx.fillStyle = color;
      ctx.fillRect(tlX + ox, track.y, cw, track.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tlX + ox, track.y, cw, track.h);
    });
  });

  // Subtle waveform bars on bottom audio track
  ctx.fillStyle = 'rgba(215, 190, 145, 0.55)';
  let wSeed = 91;
  const wRand = () => {
    wSeed = (wSeed * 16807) % 2147483647;
    return (wSeed - 1) / 2147483646;
  };
  for (let x = tlX + 26; x < tlX + 918; x += 6) {
    const bh = 3 + wRand() * 9;
    ctx.fillRect(x, tlY + 126 - bh / 2, 2.5, bh);
  }

  // Champagne Playhead indicator
  const playX = tlX + 412;
  ctx.fillStyle = '#F5F5F5';
  ctx.fillRect(playX - 1, tlY, 2.5, tlH);
  ctx.beginPath();
  ctx.moveTo(playX - 8, tlY);
  ctx.lineTo(playX + 8, tlY);
  ctx.lineTo(playX, tlY + 12);
  ctx.closePath();
  ctx.fillStyle = '#C5A46D';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRadialContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    8,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

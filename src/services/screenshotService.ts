import * as THREE from 'three';
import { AspectGuideMode, Language, ScienceEntity } from '../types/science';
import { formatReadableScale } from '../utils/units';

interface RendererBinding {
  gl: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

let activeBinding: RendererBinding | null = null;

export function registerMainRenderer(binding: RendererBinding | null): void {
  activeBinding = binding;
}

export interface CaptureOptions {
  resolution: 'hd' | '4k';
  aspect: AspectGuideMode;
  includeWatermarkStamp: boolean;
  logScale: number;
  entityName: string;
  language: Language;
}

/**
 * Renders an exact HD (1920x1080 / 1080x1920) or True 4K (3840x2160 / 2160x3840) frame
 * directly from the Three.js WebGLRenderer without any UI clutter, optionally stamping
 * a crisp museum scientific scale caption at the bottom corner.
 */
export async function captureMuseumFrame(opts: CaptureOptions): Promise<string | null> {
  if (!activeBinding) return null;
  const { gl, scene, camera } = activeBinding;

  const prevSize = new THREE.Vector2();
  gl.getSize(prevSize);
  const prevPixelRatio = gl.getPixelRatio();
  const prevAspect = camera.aspect;

  let targetW = prevSize.x * prevPixelRatio;
  let targetH = prevSize.y * prevPixelRatio;

  if (opts.resolution === '4k') {
    if (opts.aspect === '9:16') {
      targetW = 2160;
      targetH = 3840;
    } else {
      targetW = 3840;
      targetH = 2160;
    }
  } else {
    if (opts.aspect === '9:16') {
      targetW = 1080;
      targetH = 1920;
    } else if (opts.aspect === '16:9') {
      targetW = 1920;
      targetH = 1080;
    } else {
      targetW = Math.max(1920, Math.round(prevSize.x * prevPixelRatio));
      targetH = Math.round((targetW * prevSize.y) / Math.max(1, prevSize.x));
    }
  }

  try {
    gl.setPixelRatio(1);
    gl.setSize(targetW, targetH, false);
    camera.aspect = targetW / targetH;
    camera.updateProjectionMatrix();
    gl.render(scene, camera);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetW;
    outCanvas.height = targetH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(gl.domElement, 0, 0, targetW, targetH);

    if (opts.includeWatermarkStamp) {
      const readable = formatReadableScale(opts.logScale, opts.language, 'auto');
      const scaleFactor = targetW / 1920;
      const pad = Math.round(38 * scaleFactor);

      // Subtle gradient vignette bar at bottom
      const grad = ctx.createLinearGradient(0, targetH - 150 * scaleFactor, 0, targetH);
      grad.addColorStop(0, 'rgba(3, 6, 12, 0)');
      grad.addColorStop(1, 'rgba(3, 6, 12, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, targetH - 150 * scaleFactor, targetW, 150 * scaleFactor);

      ctx.fillStyle = '#38bdf8';
      ctx.font = `600 ${Math.round(20 * scaleFactor)}px Inter, "Microsoft YaHei", sans-serif`;
      ctx.fillText(
        opts.language === 'zh'
          ? '尺度之旅 — SCALE OF EVERYTHING'
          : 'SCALE OF EVERYTHING · 3D SCIENCE MUSEUM',
        pad,
        targetH - Math.round(62 * scaleFactor)
      );

      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.round(28 * scaleFactor)}px "JetBrains Mono", Consolas, monospace`;
      ctx.fillText(
        `${opts.entityName}  ·  ${readable.primary} (${readable.scientific})`,
        pad,
        targetH - Math.round(26 * scaleFactor)
      );
    }

    return outCanvas.toDataURL('image/png');
  } finally {
    // Restore live viewport camera & renderer size immediately
    gl.setPixelRatio(prevPixelRatio);
    gl.setSize(prevSize.x, prevSize.y, false);
    camera.aspect = prevAspect;
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  }
}

export function triggerDataUrlDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Generates a high-resolution scientific comparison summary poster PNG
 * showing selected entities, exact dimensions, logarithmic chart, and pairwise ratios.
 */
export function exportComparisonPosterImage(
  entities: ScienceEntity[],
  lang: Language
): void {
  const sorted = [...entities].sort((a, b) => a.logScale - b.logScale);
  const w = 1920;
  const h = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep museum background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#040814');
  bg.addColorStop(1, '#0b172e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 22px Inter, "Microsoft YaHei", sans-serif';
  ctx.fillText(
    lang === 'zh'
      ? '尺度之旅 · 万物尺寸比较实验室报告'
      : 'SCALE OF EVERYTHING · UNIVERSAL SIZE COMPARISON REPORT',
    72,
    78
  );

  const minLog = sorted[0].logScale;
  const maxLog = sorted[sorted.length - 1].logScale;
  const totalSpanOrders = (maxLog - minLog).toFixed(2);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 42px Inter, "Microsoft YaHei", sans-serif';
  ctx.fillText(
    sorted.map((e) => (lang === 'zh' ? e.nameZh : e.nameEn)).join('  vs  '),
    72,
    136
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 22px "JetBrains Mono", Consolas, sans-serif';
  ctx.fillText(
    lang === 'zh'
      ? `总计跨越 ${totalSpanOrders} 个数量级  |  最大/最小比值：10^${totalSpanOrders} 倍`
      : `Total Span: ${totalSpanOrders} Orders of Magnitude  |  Max/Min Ratio: 10^${totalSpanOrders}×`,
    72,
    180
  );

  // Draw cards & proportional / logarithmic visual bars
  const cardW = Math.floor((w - 144 - (sorted.length - 1) * 28) / sorted.length);
  sorted.forEach((ent, idx) => {
    const x = 72 + idx * (cardW + 28);
    const y = 240;
    const cardH = 720;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = ent.visualParams.primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 20);
    ctx.fill();
    ctx.stroke();

    // Proportional circle preview (true scale if span < 2 orders, else annotated log radius)
    const cx = x + cardW / 2;
    const cy = y + 210;
    const trueRatio = Math.pow(10, ent.logScale - maxLog);
    const useTrueRadius = maxLog - minLog <= 2.0;
    const rPx = useTrueRadius
      ? Math.max(3, trueRatio * 125)
      : 28 + ((ent.logScale - minLog) / Math.max(0.1, maxLog - minLog)) * 98;

    ctx.fillStyle = ent.visualParams.primaryColor + '33';
    ctx.strokeStyle = ent.visualParams.primaryColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px Inter, "Microsoft YaHei", sans-serif';
    ctx.fillText(lang === 'zh' ? ent.nameZh : ent.nameEn, x + 28, y + 410);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 24px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(ent.scientificNotation, x + 28, y + 455);

    const readable = formatReadableScale(ent.logScale, lang, 'auto');
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 20px Inter, "Microsoft YaHei", sans-serif';
    ctx.fillText(readable.primary, x + 28, y + 495);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 17px Inter, "Microsoft YaHei", sans-serif';
    const defText = lang === 'zh' ? ent.dimensionDefinitionZh : ent.dimensionDefinitionEn;
    ctx.fillText(defText.slice(0, 26), x + 28, y + 545);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '500 18px "JetBrains Mono", Consolas, monospace';
    if (idx === 0) {
      ctx.fillText(lang === 'zh' ? '基准最小对象 (1.00 ×)' : 'Smallest Reference (1.00×)', x + 28, y + 610);
    } else {
      const diff = (ent.logScale - minLog).toFixed(2);
      const mult =
        ent.logScale - minLog < 4
          ? `${Math.pow(10, ent.logScale - minLog).toFixed(1)} ×`
          : `10^${diff} ×`;
      ctx.fillText(
        lang === 'zh' ? `为最小对象的 ${mult}` : `${mult} larger than smallest`,
        x + 28,
        y + 610
      );
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '400 15px Inter, sans-serif';
    ctx.fillText(`Source: ${ent.source.slice(0, 34)}`, x + 28, y + 675);
  });

  if (maxLog - minLog > 2.0) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '500 18px Inter, "Microsoft YaHei", sans-serif';
    ctx.fillText(
      lang === 'zh'
        ? '* 科学比例声明：因跨度超过 100 倍，卡片内圆环采用对数半径示意，精确物理倍数已在数值栏标明。'
        : '* Scale Note: Due to >100× span, preview circles use logarithmic radius; exact physical ratios are listed.',
      72,
      1025
    );
  }

  triggerDataUrlDownload(
    canvas.toDataURL('image/png'),
    `scale-comparison-${Date.now()}.png`
  );
}

/**
 * Encodes current exploration state into URL search params for instant sharing.
 */
export function buildShareableSceneUrl(params: {
  logScale: number;
  entityId: string;
  mode: string;
  lang: Language;
}): string {
  const url = new URL(window.location.href);
  url.searchParams.set('scale', params.logScale.toFixed(4));
  url.searchParams.set('entity', params.entityId);
  url.searchParams.set('mode', params.mode);
  url.searchParams.set('lang', params.lang);
  return url.toString();
}

/**
 * Live Browser WebGL Canvas Video Recorder (MediaRecorder 60fps WebM)
 * Checks genuine browser capability at runtime so video recording is only shown when supported.
 */
class WebGLVideoRecorderService {
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private listeners = new Set<(recording: boolean) => void>();

  public get isSupported(): boolean {
    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      return false;
    }
    return typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype;
  }

  public get isRecording(): boolean {
    return this.recorder !== null && this.recorder.state === 'recording';
  }

  public subscribe(fn: (recording: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    const rec = this.isRecording;
    this.listeners.forEach((fn) => fn(rec));
  }

  public startCapture(fps = 60, bitrateMbps = 18): boolean {
    if (!this.isSupported || !activeBinding || this.isRecording) return false;

    const canvas = activeBinding.gl.domElement;
    const stream = canvas.captureStream(fps);

    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    this.chunks = [];
    this.recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: bitrateMbps * 1_000_000,
    });

    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    this.recorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      triggerDataUrlDownload(url, `scale-of-everything-cruise-${Date.now()}.webm`);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      this.chunks = [];
      this.recorder = null;
      this.notify();
    };

    this.recorder.start(250);
    this.notify();
    return true;
  }

  public stopCaptureAndSave(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
  }
}

export const liveVideoRecorder = new WebGLVideoRecorderService();

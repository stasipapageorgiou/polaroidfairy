/** Draws a sample Polaroid on a canvas: cream border, a simple scene, and handwriting on the bottom border. */
import { IMAGE_SIZE, JPEG_QUALITY, THUMB_SIZE } from '../storage/model';
import { seededRandom } from '../random';
import type { SampleSpec } from './sampleSpecs';

const W = IMAGE_SIZE.width;
const H = IMAGE_SIZE.height;
// Frame geometry as shares of the width (SPEC.md › Polaroid frame).
const SIDE = Math.round(W * 0.051);
const TOP = Math.round(W * 0.068);
const WINDOW = W - SIDE * 2;
const FRAME = '#f4f1ea';
const INK = '#28324f';

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toJpeg(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the sample image'))), 'image/jpeg', JPEG_QUALITY),
  );
}

function drawScene(ctx: CanvasRenderingContext2D, spec: SampleSpec) {
  const rand = seededRandom(parseInt(spec.id.slice(0, 8), 16));
  const [main, second, ...rest] = spec.swatches.map((s) => s.hex) as [string, string, ...string[]];
  const s = WINDOW;

  // The biggest color fills most of the frame as a soft gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, s);
  sky.addColorStop(0, main);
  sky.addColorStop(0.62, main);
  sky.addColorStop(1, second);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, s, s);

  // The second color as a ground band or horizon.
  const horizon = s * (0.55 + rand() * 0.15);
  ctx.fillStyle = second;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= s; x += s / 8) ctx.lineTo(x, horizon + Math.sin(x / 90 + rand() * 3) * s * 0.03);
  ctx.lineTo(s, s);
  ctx.lineTo(0, s);
  ctx.fill();

  // Smaller colors as shapes: a sun, people, flowers, windows.
  rest.forEach((hex, k) => {
    const share = spec.swatches[k + 2]!.share;
    ctx.fillStyle = hex;
    const count = 1 + Math.floor(rand() * 3);
    for (let n = 0; n < count; n++) {
      const r = Math.sqrt((share * s * s) / (Math.PI * count)) * (0.8 + rand() * 0.4);
      const x = r + rand() * (s - 2 * r);
      const y = r + rand() * (s - 2 * r);
      ctx.beginPath();
      if ((k + n) % 2 === 0) ctx.arc(x, y, r, 0, Math.PI * 2);
      else ctx.roundRect(x - r, y - r * 0.8, r * 2, r * 1.6, r * 0.25);
      ctx.fill();
    }
  });

  // Instant-film softness: a gentle vignette.
  const v = ctx.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, s, s);
}

/** Draws the full 1200 × 1459 Polaroid and its 400 × 486 thumbnail, both as JPEG. */
export async function drawSample(spec: SampleSpec): Promise<{ image: Blob; thumb: Blob }> {
  await document.fonts.load(`110px Caveat`).catch(() => undefined);

  const full = canvas(W, H);
  const ctx = full.getContext('2d')!;
  ctx.fillStyle = FRAME;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(SIDE, TOP);
  ctx.beginPath();
  ctx.rect(0, 0, WINDOW, WINDOW);
  ctx.clip();
  drawScene(ctx, spec);
  ctx.restore();

  if (spec.handwriting) {
    const rand = seededRandom(spec.year * 31 + (spec.month ?? 0));
    const borderTop = TOP + WINDOW;
    ctx.save();
    ctx.translate(W / 2, borderTop + (H - borderTop) / 2);
    ctx.rotate((rand() - 0.5) * 0.06);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 120;
    ctx.font = `500 ${size}px Caveat, cursive`;
    while (ctx.measureText(spec.handwriting).width > WINDOW * 0.9 && size > 50) {
      size -= 6;
      ctx.font = `500 ${size}px Caveat, cursive`;
    }
    ctx.fillText(spec.handwriting, 0, 0);
    ctx.restore();
  }

  const small = canvas(THUMB_SIZE.width, THUMB_SIZE.height);
  const sctx = small.getContext('2d')!;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(full, 0, 0, THUMB_SIZE.width, THUMB_SIZE.height);

  const [image, thumb] = await Promise.all([toJpeg(full), toJpeg(small)]);
  return { image, thumb };
}

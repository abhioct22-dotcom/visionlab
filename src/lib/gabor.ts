import { srgbByte } from './color';

export interface GratingSpec {
  /** Orientation in degrees, 0 = vertical stripes, positive = tilted clockwise. */
  tiltDeg: number;
  /** Michelson contrast 0..1 (nominal, uncalibrated). */
  contrast: number;
  /** Stripe cycles across the patch diameter. */
  cycles: number;
  /** true = Gaussian envelope (Gabor); false = hard-edged disc with soft rim. */
  gaussian: boolean;
  phase?: number;
}

/** Mean luminance (linear) of the grey background used for grating stimuli. */
export const MID_GREY = 0.5;
export const MID_GREY_CSS = `rgb(${srgbByte(MID_GREY)},${srgbByte(MID_GREY)},${srgbByte(MID_GREY)})`;

/**
 * Draws a grating patch into an ImageData-sized square at (ox, oy) on a 2D canvas.
 * `px` is the patch size in device pixels.
 */
export function drawGrating(ctx: CanvasRenderingContext2D, ox: number, oy: number, px: number, g: GratingSpec) {
  const img = ctx.createImageData(px, px);
  const c = px / 2;
  const theta = (g.tiltDeg * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const k = (2 * Math.PI * g.cycles) / px;
  const sigma = px / 6;
  const phase = g.phase ?? Math.random() * Math.PI * 2;
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const dx = x - c;
      const dy = y - c;
      // Rotating the axis: tilt clockwise from vertical stripes.
      const u = dx * cos + dy * sin;
      let env: number;
      const r = Math.sqrt(dx * dx + dy * dy);
      if (g.gaussian) env = Math.exp(-(r * r) / (2 * sigma * sigma));
      else env = r < c * 0.85 ? 1 : r < c ? 0.5 + 0.5 * Math.cos(((r - c * 0.85) / (c * 0.15)) * Math.PI) : 0;
      const lum = MID_GREY * (1 + g.contrast * env * Math.sin(k * u + phase));
      const v = srgbByte(lum);
      const i = (y * px + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, ox, oy);
}

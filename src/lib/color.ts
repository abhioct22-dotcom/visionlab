/**
 * Nominal contrast helpers. The display is NOT calibrated: these values describe the
 * pixel values the app requested, not measured luminance on the screen.
 */
function linearToSrgb(v: number): number {
  const c = Math.max(0, Math.min(1, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

/** Grey level for a target whose nominal Weber contrast against a background of luminance `bg` (0..1) is `contrastPct`. */
export function greyForContrast(contrastPct: number, bg = 1): string {
  const lum = bg * (1 - Math.max(0, Math.min(100, contrastPct)) / 100);
  const v = Math.round(linearToSrgb(lum) * 255);
  return `rgb(${v},${v},${v})`;
}

export function srgbByte(linear: number): number {
  return Math.round(linearToSrgb(linear) * 255);
}

export function round(n: number, digits = 1): number {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}

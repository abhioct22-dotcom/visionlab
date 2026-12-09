import { createContext, useContext, type ReactNode } from 'react';
import { greyForContrast } from './color';
import type { DichopticProtocol, Eye, IntegrationProtocol, MonocularProtocol } from './types';

/**
 * Rendering context for a session.
 *  - Standard exercises draw grey-on-white with `ink`, scaled by clinician `limits` in monocular mode.
 *  - Dichoptic / integration tasks draw on black through red-cyan glasses: red light reaches only the eye behind
 *    the red lens and cyan light only the eye behind the cyan lens. `channels` gives each eye its colour at the
 *    clinician-specified contrast. Nothing here picks a contrast on its own.
 */
export interface Limits {
  sizeScale: number;
  minContrastPct: number;
  minSpacing: number;
}

export interface Channels {
  trainedEye: Eye;
  fellowEye: Eye;
  redLensEye: Eye;
  contrast: Record<Eye, number>;
  /** CSS colour for content that only `eye` should see, at that eye's protocol contrast (or a scaled fraction of it). */
  color: (eye: Eye, scale?: number) => string;
  /** Raw 0-255 channel value for `eye` at its protocol contrast. */
  level: (eye: Eye) => number;
  lens: (eye: Eye) => 'red' | 'cyan';
}

export interface StimContext {
  bg: string;
  ink: (contrastPct: number) => string;
  limits: Limits;
  channels: Channels | null;
  /** Integration mode: clinician-set random-dot disparity range (CSS px). */
  disparity?: { maxPx: number; minPx: number };
}

const NO_LIMITS: Limits = { sizeScale: 1, minContrastPct: 0, minSpacing: 0 };
export const DEFAULT_CTX: StimContext = { bg: '#ffffff', ink: (c) => greyForContrast(c), limits: NO_LIMITS, channels: null };

export function monocularCtx(p: MonocularProtocol): StimContext {
  return {
    ...DEFAULT_CTX,
    limits: {
      sizeScale: p.sizeScale && p.sizeScale > 0 ? p.sizeScale : 1,
      minContrastPct: p.minContrastPct ?? 0,
      minSpacing: p.minSpacing ?? 0,
    },
  };
}

/** Nominal channel intensity on black for a contrast % (uncalibrated, sRGB-encoded). */
export function channelValue(contrastPct: number): number {
  return Math.round(255 * Math.pow(Math.max(0, Math.min(100, contrastPct)) / 100, 1 / 2.2));
}

export function channelsFor(p: DichopticProtocol | IntegrationProtocol): Channels {
  const other = (e: Eye): Eye => (e === 'right' ? 'left' : 'right');
  const contrast: Record<Eye, number> = { right: p.rightEyeContrastPct, left: p.leftEyeContrastPct };
  const lens = (eye: Eye) => (eye === p.redLensEye ? 'red' : 'cyan') as 'red' | 'cyan';
  const level = (eye: Eye) => channelValue(contrast[eye]);
  return {
    trainedEye: p.trainedEye,
    fellowEye: other(p.trainedEye),
    redLensEye: p.redLensEye,
    contrast,
    lens,
    level,
    color: (eye, scale = 1) => {
      const v = Math.round(channelValue(contrast[eye] * scale));
      return lens(eye) === 'red' ? `rgb(${v},0,0)` : `rgb(0,${v},${v})`;
    },
  };
}

export function dichopticCtx(p: DichopticProtocol | IntegrationProtocol): StimContext {
  const ctx: StimContext = { ...DEFAULT_CTX, bg: '#000000', channels: channelsFor(p) };
  if ('disparityMaxPx' in p) ctx.disparity = { maxPx: p.disparityMaxPx, minPx: p.disparityMinPx };
  return ctx;
}

const Ctx = createContext<StimContext>(DEFAULT_CTX);
export function StimProvider({ value, children }: { value: StimContext; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useStim() {
  return useContext(Ctx);
}
/** Back-compat alias used by standard modules. */
export const usePalette = useStim;

import { useId } from 'react';

export type Dir = 'right' | 'down' | 'left' | 'up';
export const DIRS: Dir[] = ['up', 'right', 'down', 'left'];
const ROT: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 };

interface OptoProps {
  dir: Dir;
  size: number;
  color: string;
  title?: string;
}

/** Tumbling E drawn on a 5x5 grid (stroke and gap = 1/5 of letter height). */
export function TumblingE({ dir, size, color, title }: OptoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 5 5" role="img" aria-label={title ?? 'E symbol'} shapeRendering="crispEdges">
      <g transform={`rotate(${ROT[dir]} 2.5 2.5)`} fill={color}>
        <rect x="0" y="0" width="1" height="5" />
        <rect x="0" y="0" width="5" height="1" />
        <rect x="0" y="2" width="5" height="1" />
        <rect x="0" y="4" width="5" height="1" />
      </g>
    </svg>
  );
}

/** Landolt C: ring with outer diameter 5 units, stroke 1 unit, gap 1 unit. */
export function LandoltC({ dir, size, color, title }: OptoProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 5 5" role="img" aria-label={title ?? 'C ring'}>
      <defs>
        <mask id={`gap${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="5" height="5">
          <rect x="0" y="0" width="5" height="5" fill="white" />
          <rect x="2.5" y="2" width="2.6" height="1" fill="black" transform={`rotate(${ROT[dir]} 2.5 2.5)`} />
        </mask>
      </defs>
      <circle cx="2.5" cy="2.5" r="2" fill="none" stroke={color} strokeWidth="1" mask={`url(#gap${id})`} />
    </svg>
  );
}

const ARROW: Record<Dir, string> = { up: '↑', right: '→', down: '↓', left: '←' };

interface PadProps {
  onPick: (d: Dir) => void;
  onSkip: () => void;
  disabled?: boolean;
  label?: string;
}

/** Four large direction buttons plus a no-guess "Can't see clearly" option. */
export function DirectionPad({ onPick, onSkip, disabled, label = 'Which way is the opening?' }: PadProps) {
  return (
    <div className="pad" role="group" aria-label={label}>
      <p className="pad-label">{label}</p>
      <div className="pad-grid">
        <span />
        <button className="pad-btn" disabled={disabled} onClick={() => onPick('up')} aria-label="Up">{ARROW.up}</button>
        <span />
        <button className="pad-btn" disabled={disabled} onClick={() => onPick('left')} aria-label="Left">{ARROW.left}</button>
        <span />
        <button className="pad-btn" disabled={disabled} onClick={() => onPick('right')} aria-label="Right">{ARROW.right}</button>
        <span />
        <button className="pad-btn" disabled={disabled} onClick={() => onPick('down')} aria-label="Down">{ARROW.down}</button>
        <span />
      </div>
      <SkipButton onSkip={onSkip} disabled={disabled} />
    </div>
  );
}

export function SkipButton({ onSkip, disabled }: { onSkip: () => void; disabled?: boolean }) {
  return (
    <button className="btn btn-ghost skip-btn" disabled={disabled} onClick={onSkip}>
      Can't see clearly (no guess)
    </button>
  );
}

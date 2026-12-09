import type { CSSProperties, ReactNode } from 'react';
import { useStim } from '../lib/palette';

/** Stimulus area: white for standard exercises, black for red-cyan dichoptic tasks. */
export function StimPanel({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const p = useStim();
  return (
    <div className={'stim-panel ' + className} style={{ background: p.bg, ...style }}>
      {children}
    </div>
  );
}

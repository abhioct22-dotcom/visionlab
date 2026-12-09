import { useCallback, useEffect, useRef, useState } from 'react';
import { StimPanel } from '../components/StimPanel';
import { geo } from '../lib/adaptive';
import { useStim } from '../lib/palette';
import { randInt } from '../lib/random';
import type { ModuleDef, ModuleProps } from './types';

const MAX = 15;
const COLS = 10;
const ROWS = 16;
type Cells = [number, number][];
const PIECES: Cells[] = [
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
];

interface Piece {
  cells: Cells;
  x: number;
  y: number;
}

export function fallMs(level: number) {
  return Math.round(geo(level, MAX, 1000, 280));
}

const emptyBoard = () => Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0));
const newPiece = (): Piece => ({ cells: PIECES[randInt(PIECES.length)].map(([a, b]) => [a, b] as [number, number]), x: 3, y: 0 });
const rotate = (cells: Cells): Cells => {
  const r = cells.map(([x, y]) => [-y, x] as [number, number]);
  const mx = Math.min(...r.map((c) => c[0]));
  const my = Math.min(...r.map((c) => c[1]));
  return r.map(([x, y]) => [x - mx, y - my] as [number, number]);
};
function fits(board: number[][], p: Piece) {
  return p.cells.every(([cx, cy]) => {
    const x = p.x + cx;
    const y = p.y + cy;
    return x >= 0 && x < COLS && y < ROWS && (y < 0 || !board[y][x]);
  });
}
function holes(board: number[][]) {
  let n = 0;
  for (let x = 0; x < COLS; x++) {
    let roof = false;
    for (let y = 0; y < ROWS; y++) {
      if (board[y][x]) roof = true;
      else if (roof) n++;
    }
  }
  return n;
}

/**
 * Falling-block puzzle split between the eyes: the falling piece is drawn only for the trained eye and the
 * settled stack only for the fellow eye, so placing pieces well needs both. Each placed piece is one "trial":
 * correct if it leaves no new covered gaps.
 */
function DichBlocksModule({ level, disabled, onAnswer }: ModuleProps) {
  const { channels } = useStim();
  const board = useRef(emptyBoard());
  const piece = useRef<Piece>(newPiece());
  const [, force] = useState(0);
  const [lines, setLines] = useState(0);
  const cell = Math.floor(Math.min(window.innerWidth - 60, 300) / COLS);
  const W = cell * COLS;
  const H = cell * ROWS;
  const canvas = useRef<HTMLCanvasElement>(null);
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const lastAnswer = useRef(onAnswer);
  lastAnswer.current = onAnswer;

  const draw = useCallback(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !channels) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    // Settled stack: fellow eye only.
    ctx.fillStyle = channels.color(channels.fellowEye);
    board.current.forEach((row, y) => row.forEach((v, x) => v && ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2)));
    // Falling piece: trained eye only.
    ctx.fillStyle = channels.color(channels.trainedEye);
    const p = piece.current;
    p.cells.forEach(([cx, cy]) => ctx.fillRect((p.x + cx) * cell + 1, (p.y + cy) * cell + 1, cell - 2, cell - 2));
    // Well walls: dim, both eyes, as a shared fusion frame.
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgb(70,70,70)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);
  }, [channels, cell, W, H, dpr]);

  const lock = useCallback(() => {
    const before = holes(board.current);
    const p = piece.current;
    p.cells.forEach(([cx, cy]) => {
      const y = p.y + cy;
      if (y >= 0) board.current[y][p.x + cx] = 1;
    });
    let cleared = 0;
    board.current = board.current.filter((row) => {
      if (row.every(Boolean)) {
        cleared++;
        return false;
      }
      return true;
    });
    while (board.current.length < ROWS) board.current.unshift(Array<number>(COLS).fill(0));
    if (cleared) setLines((l) => l + cleared);
    const clean = holes(board.current) <= before;
    const next = newPiece();
    let topOut = false;
    if (!fits(board.current, next)) {
      board.current = emptyBoard();
      topOut = true;
    }
    piece.current = next;
    const stim = { sizePx: cell, contrastPct: channels?.contrast[channels.trainedEye] ?? 100, spacing: null, detail: `fall ${fallMs(level)} ms/row${cleared ? `, cleared ${cleared}` : ''}${topOut ? ', board full' : ''}` };
    lastAnswer.current(clean && !topOut, stim);
  }, [cell, channels, level]);

  const move = useCallback(
    (dx: number, dy: number, rot = false) => {
      const p = piece.current;
      const cand: Piece = { cells: rot ? rotate(p.cells) : p.cells, x: p.x + dx, y: p.y + dy };
      if (fits(board.current, cand)) {
        piece.current = cand;
        draw();
        return true;
      }
      if (dy > 0) lock();
      draw();
      return false;
    },
    [draw, lock],
  );

  useEffect(() => {
    if (disabled) return;
    const t = setInterval(() => move(0, 1), fallMs(level));
    return () => clearInterval(t);
  }, [disabled, level, move]);

  useEffect(() => {
    draw();
    force((n) => n + 1);
  }, [draw]);

  if (!channels) return <p>Dichoptic settings missing.</p>;
  const hardDrop = () => {
    while (move(0, 1)) {
      /* fall */
    }
  };
  return (
    <>
      <StimPanel style={{ minHeight: 0, padding: 8 }}>
        <canvas ref={canvas} width={W * dpr} height={H * dpr} style={{ width: W, height: H, display: 'block' }} role="img" aria-label="Falling block game" />
      </StimPanel>
      <p className="pad-label">Lines cleared: {lines}</p>
      <div className="choice-row game-pad">
        <button className="pad-btn" disabled={disabled} onClick={() => move(-1, 0)} aria-label="Move left">←</button>
        <button className="pad-btn" disabled={disabled} onClick={() => move(0, 0, true)} aria-label="Rotate">⟳</button>
        <button className="pad-btn" disabled={disabled} onClick={() => move(1, 0)} aria-label="Move right">→</button>
        <button className="pad-btn" disabled={disabled} onClick={hardDrop} aria-label="Drop">⤓</button>
      </div>
    </>
  );
}

export const dichBlocks: ModuleDef = {
  id: 'dichBlocks',
  name: 'Split-view block drop',
  short: 'Stack falling blocks; the piece and the stack go to different eyes.',
  instructions:
    'Wear your red-cyan glasses over your usual glasses, both eyes open. The falling piece is shown only to your trained eye and the blocks already landed only to your other eye. Move (← →), rotate (⟳) and drop (⤓) pieces to fill rows. A placement counts as good if it leaves no covered gaps. Pieces fall faster as you do well.',
  adapts: 'Falling speed',
  maxLevel: MAX,
  trialsPerBlock: 20,
  continuous: true,
  correctLabel: 'clean placements',
  Component: DichBlocksModule,
};

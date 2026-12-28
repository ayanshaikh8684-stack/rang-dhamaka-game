import {
  BOARD_SIZE,
  type BlockColorId,
  type BlockColorTheme,
  type BlockPiece,
  type BoardGrid,
  type LineClearInfo,
} from './types';

export const BLOCK_COLORS: Record<BlockColorId, BlockColorTheme> = {
  coral: {
    id: 'coral',
    base: 'linear-gradient(180deg, #FF6B7D 0%, #E11D48 100%)',
    light: '#FFA4AE',
    dark: '#9F1239',
    glow: '#FB7185',
    ghost: 'rgba(251, 113, 133, 0.42)',
  },
  orange: {
    id: 'orange',
    base: 'linear-gradient(180deg, #FFA94D 0%, #EA580C 100%)',
    light: '#FFD19A',
    dark: '#9A3412',
    glow: '#FB923C',
    ghost: 'rgba(251, 146, 60, 0.42)',
  },
  gold: {
    id: 'gold',
    base: 'linear-gradient(180deg, #FFE047 0%, #EAB308 100%)',
    light: '#FFF3A3',
    dark: '#A16207',
    glow: '#FACC15',
    ghost: 'rgba(250, 204, 21, 0.44)',
  },
  emerald: {
    id: 'emerald',
    base: 'linear-gradient(180deg, #4ADE80 0%, #16A34A 100%)',
    light: '#A7F3C0',
    dark: '#14532D',
    glow: '#4ADE80',
    ghost: 'rgba(74, 222, 128, 0.42)',
  },
  cyan: {
    id: 'cyan',
    base: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 100%)',
    light: '#A5E3FD',
    dark: '#0C4A6E',
    glow: '#38BDF8',
    ghost: 'rgba(56, 189, 248, 0.42)',
  },
  blue: {
    id: 'blue',
    base: 'linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)',
    light: '#BFD9FD',
    dark: '#1E3A8A',
    glow: '#60A5FA',
    ghost: 'rgba(96, 165, 250, 0.42)',
  },
  purple: {
    id: 'purple',
    base: 'linear-gradient(180deg, #C084FC 0%, #7C3AED 100%)',
    light: '#E3C4FE',
    dark: '#4C1D95',
    glow: '#C084FC',
    ghost: 'rgba(192, 132, 252, 0.42)',
  },
  pink: {
    id: 'pink',
    base: 'linear-gradient(180deg, #F472B6 0%, #DB2777 100%)',
    light: '#FBC2DF',
    dark: '#831843',
    glow: '#F472B6',
    ghost: 'rgba(244, 114, 182, 0.42)',
  },
};

export const COLOR_IDS: BlockColorId[] = Object.keys(BLOCK_COLORS) as BlockColorId[];

interface ShapeDef {
  id: string;
  matrix: number[][];
  weight: number;
  isLarge?: boolean;
}

export const PIECE_SHAPES: ShapeDef[] = [
  // Small basics
  { id: 'dot', matrix: [[1]], weight: 4 },
  { id: 'h2', matrix: [[1, 1]], weight: 7 },
  { id: 'v2', matrix: [[1], [1]], weight: 7 },
  { id: 'h3', matrix: [[1, 1, 1]], weight: 9 },
  { id: 'v3', matrix: [[1], [1], [1]], weight: 9 },
  { id: 'h4', matrix: [[1, 1, 1, 1]], weight: 7 },
  { id: 'v4', matrix: [[1], [1], [1], [1]], weight: 7 },
  { id: 'h5', matrix: [[1, 1, 1, 1, 1]], weight: 4, isLarge: true },
  { id: 'v5', matrix: [[1], [1], [1], [1], [1]], weight: 4, isLarge: true },

  // Squares & rectangles
  {
    id: 'sq2',
    matrix: [
      [1, 1],
      [1, 1],
    ],
    weight: 10,
  },
  {
    id: 'sq3',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 4,
    isLarge: true,
  },
  {
    id: 'rect2x3',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 4,
    isLarge: true,
  },
  {
    id: 'rect3x2',
    matrix: [
      [1, 1],
      [1, 1],
      [1, 1],
    ],
    weight: 4,
    isLarge: true,
  },

  // Small L corners (3 cells)
  {
    id: 'sl1',
    matrix: [
      [1, 0],
      [1, 1],
    ],
    weight: 7,
  },
  {
    id: 'sl2',
    matrix: [
      [0, 1],
      [1, 1],
    ],
    weight: 7,
  },
  {
    id: 'sl3',
    matrix: [
      [1, 1],
      [1, 0],
    ],
    weight: 7,
  },
  {
    id: 'sl4',
    matrix: [
      [1, 1],
      [0, 1],
    ],
    weight: 7,
  },

  // Big L corners (5 cells, 3x3)
  {
    id: 'bl1',
    matrix: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ],
    weight: 4,
    isLarge: true,
  },
  {
    id: 'bl2',
    matrix: [
      [0, 0, 1],
      [0, 0, 1],
      [1, 1, 1],
    ],
    weight: 4,
    isLarge: true,
  },
  {
    id: 'bl3',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
    weight: 4,
    isLarge: true,
  },
  {
    id: 'bl4',
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1],
    ],
    weight: 4,
    isLarge: true,
  },

  // Classic L / J (4 cells)
  {
    id: 'l1',
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    weight: 5,
  },
  {
    id: 'l2',
    matrix: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
    weight: 5,
  },
  {
    id: 'l3',
    matrix: [
      [1, 1],
      [1, 0],
      [1, 0],
    ],
    weight: 5,
  },
  {
    id: 'l4',
    matrix: [
      [1, 1],
      [0, 1],
      [0, 1],
    ],
    weight: 5,
  },
  {
    id: 'lh1',
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    weight: 5,
  },
  {
    id: 'lh2',
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    weight: 5,
  },
  {
    id: 'lh3',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
    ],
    weight: 5,
  },
  {
    id: 'lh4',
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
    ],
    weight: 5,
  },

  // T shapes
  {
    id: 't1',
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    weight: 6,
  },
  {
    id: 't2',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    weight: 6,
  },
  {
    id: 't3',
    matrix: [
      [1, 0],
      [1, 1],
      [1, 0],
    ],
    weight: 5,
  },
  {
    id: 't4',
    matrix: [
      [0, 1],
      [1, 1],
      [0, 1],
    ],
    weight: 5,
  },

  // S / Z shapes
  {
    id: 's1',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    weight: 4,
  },
  {
    id: 'z1',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    weight: 4,
  },
  {
    id: 's2',
    matrix: [
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    weight: 3,
  },
  {
    id: 'z2',
    matrix: [
      [0, 1],
      [1, 1],
      [1, 0],
    ],
    weight: 3,
  },
];

let pieceCounter = 0;

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function countCells(matrix: number[][]): number {
  let count = 0;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) count++;
    }
  }
  return count;
}

export function countEmptyCells(board: BoardGrid): number {
  let empty = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c]) empty++;
    }
  }
  return empty;
}

export function canPlacePiece(
  board: BoardGrid,
  matrix: number[][],
  startRow: number,
  startCol: number
): boolean {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const br = startRow + r;
      const bc = startCol + c;
      if (br < 0 || br >= BOARD_SIZE || bc < 0 || bc >= BOARD_SIZE) return false;
      if (board[br][bc] !== null) return false;
    }
  }
  return true;
}

export function canPieceFitAnywhere(board: BoardGrid, matrix: number[][]): boolean {
  const maxR = BOARD_SIZE - matrix.length;
  const maxC = BOARD_SIZE - matrix[0].length;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlacePiece(board, matrix, r, c)) return true;
    }
  }
  return false;
}

export function placePieceOnBoard(
  board: BoardGrid,
  piece: BlockPiece,
  startRow: number,
  startCol: number,
  placedId: number
): BoardGrid {
  const next = board.map((row) => row.slice());
  for (let r = 0; r < piece.matrix.length; r++) {
    for (let c = 0; c < piece.matrix[r].length; c++) {
      if (!piece.matrix[r][c]) continue;
      next[startRow + r][startCol + c] = {
        colorId: piece.colorId,
        placedId,
      };
    }
  }
  return next;
}

export function getCompletedLines(board: BoardGrid): LineClearInfo {
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c]) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!board[r][c]) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function simulateCompletedLines(
  board: BoardGrid,
  piece: BlockPiece,
  startRow: number,
  startCol: number
): LineClearInfo {
  const rows: number[] = [];
  const cols: number[] = [];

  const occupies = (r: number, c: number): boolean => {
    if (board[r][c] !== null) return true;
    const pr = r - startRow;
    const pc = c - startCol;
    if (
      pr >= 0 &&
      pr < piece.matrix.length &&
      pc >= 0 &&
      pc < piece.matrix[pr].length &&
      piece.matrix[pr][pc] === 1
    ) {
      return true;
    }
    return false;
  };

  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!occupies(r, c)) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!occupies(r, c)) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function clearLinesFromBoard(board: BoardGrid, lines: LineClearInfo): BoardGrid {
  const rowSet = new Set(lines.rows);
  const colSet = new Set(lines.cols);
  return board.map((row, r) =>
    row.map((cell, c) => (rowSet.has(r) || colSet.has(c) ? null : cell))
  );
}

export function isBoardEmpty(board: BoardGrid): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
}

export function hasAnyValidMove(board: BoardGrid, tray: BlockPiece[]): boolean {
  return tray.some((piece) => !piece.used && canPieceFitAnywhere(board, piece.matrix));
}

function pickWeightedShape(pool: ShapeDef[]): ShapeDef {
  const total = pool.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (const s of pool) {
    roll -= s.weight;
    if (roll <= 0) return s;
  }
  return pool[0];
}

function pickDistinctColors(count: number): BlockColorId[] {
  const shuffled = [...COLOR_IDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function instantiatePiece(shape: ShapeDef, colorId: BlockColorId): BlockPiece {
  pieceCounter += 1;
  return {
    id: `p-${Date.now()}-${pieceCounter}-${Math.random().toString(36).slice(2, 6)}`,
    shapeId: shape.id,
    matrix: shape.matrix,
    colorId,
    cellCount: countCells(shape.matrix),
    used: false,
  };
}

/**
 * Generates 3 varied, colorful pieces. Keeps early/mid game fun and fair
 * by avoiding duplicate shapes and limiting large pieces on crowded boards,
 * while remaining authentic so the board can naturally reach Game Over.
 */
export function generateTray(board: BoardGrid): BlockPiece[] {
  const emptyCount = countEmptyCells(board);
  const crowded = emptyCount < 24;
  const colors = pickDistinctColors(3);
  const chosenShapes: ShapeDef[] = [];
  let largeCount = 0;

  for (let i = 0; i < 3; i++) {
    const usedIds = new Set(chosenShapes.map((s) => s.id));
    let pool = PIECE_SHAPES.filter((s) => !usedIds.has(s.id));
    if (crowded && largeCount >= 1) {
      pool = pool.filter((s) => !s.isLarge);
    }
    const shape = pickWeightedShape(pool);
    if (shape.isLarge) largeCount++;
    chosenShapes.push(shape);
  }

  const tray = chosenShapes.map((shape, idx) => instantiatePiece(shape, colors[idx]));

  // Prevent frustrating unfair dead-ends when the board still has generous room
  if (emptyCount >= 22 && !hasAnyValidMove(board, tray)) {
    const fittingShapes = PIECE_SHAPES.filter(
      (s) => !s.isLarge && canPieceFitAnywhere(board, s.matrix)
    );
    if (fittingShapes.length > 0) {
      const replacement = pickWeightedShape(fittingShapes);
      tray[1] = instantiatePiece(replacement, colors[1]);
    }
  }

  return tray;
}

export function calculateLineClearScore(
  lineCount: number,
  streak: number
): { points: number; multiplier: number; isMulti: boolean } {
  if (lineCount <= 0) return { points: 0, multiplier: 1, isMulti: false };
  const baseByLines: Record<number, number> = {
    1: 100,
    2: 260,
    3: 480,
    4: 760,
  };
  const base = baseByLines[lineCount] ?? lineCount * 240;
  const multiplier = 1 + Math.max(0, streak - 1) * 0.5;
  const points = Math.round((base * multiplier) / 10) * 10;
  return { points, multiplier, isMulti: lineCount >= 2 };
}

export interface NearMissInfo {
  rows: number[];
  cols: number[];
  /** Empty cell keys ("r,c") that are the single missing block in a 7/8 row or column */
  targetCells: Set<string>;
}

/**
 * Finds rows and columns that are exactly one empty cell away from clearing.
 */
export function getNearMissLines(board: BoardGrid): NearMissInfo {
  const rows: number[] = [];
  const cols: number[] = [];
  const targetCells = new Set<string>();

  for (let r = 0; r < BOARD_SIZE; r++) {
    let emptyCount = 0;
    let emptyCol = -1;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c]) {
        emptyCount++;
        emptyCol = c;
        if (emptyCount > 1) break;
      }
    }
    if (emptyCount === 1 && emptyCol !== -1) {
      rows.push(r);
      targetCells.add(`${r},${emptyCol}`);
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let emptyCount = 0;
    let emptyRow = -1;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!board[r][c]) {
        emptyCount++;
        emptyRow = r;
        if (emptyCount > 1) break;
      }
    }
    if (emptyCount === 1 && emptyRow !== -1) {
      cols.push(c);
      targetCells.add(`${emptyRow},${c}`);
    }
  }

  return { rows, cols, targetCells };
}

export function getComboHindiTitle(lineCount: number, streak: number): string {
  if (lineCount >= 5) return 'महा धमाका!';
  if (lineCount === 4) return 'चौका धमाका!';
  if (lineCount === 3) return 'ट्रिपल धमाका!';
  if (lineCount === 2) return 'डबल धमाका!';
  if (streak >= 5) return 'धमाकेदार!';
  if (streak === 4) return 'बेमिसाल!';
  if (streak === 3) return 'ज़बरदस्त!';
  if (streak === 2) return 'शानदार!';
  return '';
}

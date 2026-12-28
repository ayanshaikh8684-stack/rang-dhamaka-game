export const BOARD_SIZE = 8;

export type BlockColorId =
  | 'coral'
  | 'orange'
  | 'gold'
  | 'emerald'
  | 'cyan'
  | 'blue'
  | 'purple'
  | 'pink';

export interface BlockColorTheme {
  id: BlockColorId;
  /** Top-to-bottom glossy fill */
  base: string;
  /** Lighter top bevel edge */
  light: string;
  /** Deeper bottom bevel edge */
  dark: string;
  /** Particle burst & glow color */
  glow: string;
  /** Preview highlight color */
  ghost: string;
}

export interface BoardCell {
  colorId: BlockColorId;
  /** Timestamp/nonce for subtle pop-in animation when just placed */
  placedId?: number;
}

export type BoardGrid = (BoardCell | null)[][];

export interface BlockPiece {
  id: string;
  shapeId: string;
  matrix: number[][];
  colorId: BlockColorId;
  cellCount: number;
  used: boolean;
}

export interface LineClearInfo {
  rows: number[];
  cols: number[];
}

export interface FloatingText {
  id: string;
  text: string;
  subText?: string;
  xPercent: number;
  yPercent: number;
  color: string;
  size: 'md' | 'lg' | 'xl';
}

export interface ClearingCell {
  row: number;
  col: number;
  colorId: BlockColorId;
  delayMs: number;
}

export type GamePhase = 'PLAYING' | 'GAME_OVER';

export interface SavedGameState {
  board: BoardGrid;
  tray: BlockPiece[];
  score: number;
  streak: number;
  movesSinceClear: number;
  bestCombo: number;
  linesClearedTotal: number;
  phase: GamePhase;
}

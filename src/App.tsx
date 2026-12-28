import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import {
  BLOCK_COLORS,
  calculateLineClearScore,
  canPieceFitAnywhere,
  canPlacePiece,
  clearLinesFromBoard,
  createEmptyBoard,
  generateTray,
  getComboHindiTitle,
  getCompletedLines,
  getNearMissLines,
  hasAnyValidMove,
  isBoardEmpty,
  placePieceOnBoard,
  simulateCompletedLines,
} from './game/pieces';
import { sound } from './game/sound';
import {
  loadBestScore,
  loadSavedGame,
  saveBestScore,
  saveGameState,
} from './game/storage';
import {
  BOARD_SIZE,
  type BlockPiece,
  type BoardGrid,
  type ClearingCell,
  type FloatingText,
  type GamePhase,
  type LineClearInfo,
} from './game/types';
import { BlockTile } from './components/BlockTile';
import { GameOverModal } from './components/GameOverModal';
import { ParticleCanvas, type ParticleCanvasHandle } from './components/ParticleCanvas';
import { PiecePreview } from './components/PiecePreview';

interface DragState {
  pieceIndex: number;
  piece: BlockPiece;
  pointerId: number;
  pointerType: string;
  x: number;
  y: number;
  offsetY: number;
  snapRow: number | null;
  snapCol: number | null;
  previewClears: LineClearInfo;
}

interface ComboBanner {
  id: number;
  title: string;
  sub?: string;
  color: string;
}

const GRID_GAP = 4;
const CLEAR_DURATION_MS = 320;
const GAME_OVER_DELAY_MS = 460;

function useAnimatedNumber(target: number): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const start = currentRef.current;
    const diff = target - start;
    if (diff === 0) return;

    const duration = Math.min(360, Math.max(140, Math.abs(diff) * 0.9));
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(start + diff * eased);
      currentRef.current = val;
      setDisplay(val);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return display;
}

function getInitialGame() {
  const saved = loadSavedGame();
  if (saved && saved.phase === 'PLAYING' && saved.tray.some((p) => !p.used)) {
    return saved;
  }
  const board = createEmptyBoard();
  return {
    board,
    tray: generateTray(board),
    score: 0,
    streak: 0,
    movesSinceClear: 0,
    bestCombo: 0,
    linesClearedTotal: 0,
    phase: 'PLAYING' as GamePhase,
  };
}

export default function App() {
  const initial = useMemo(() => getInitialGame(), []);

  const [board, setBoard] = useState<BoardGrid>(initial.board);
  const [tray, setTray] = useState<BlockPiece[]>(initial.tray);
  const [score, setScore] = useState<number>(initial.score);
  const [bestScore, setBestScore] = useState<number>(() =>
    Math.max(loadBestScore(), initial.score)
  );
  const [isNewBest, setIsNewBest] = useState(false);
  const [streak, setStreak] = useState<number>(initial.streak);
  const [movesSinceClear, setMovesSinceClear] = useState<number>(initial.movesSinceClear);
  const [bestCombo, setBestCombo] = useState<number>(initial.bestCombo);
  const [linesClearedTotal, setLinesClearedTotal] = useState<number>(initial.linesClearedTotal);
  const [phase, setPhase] = useState<GamePhase>(initial.phase);

  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [clearingCells, setClearingCells] = useState<ClearingCell[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [comboBanner, setComboBanner] = useState<ComboBanner | null>(null);
  const [shakeClass, setShakeClass] = useState<string>('');
  const [scoreBumpKey, setScoreBumpKey] = useState(0);
  const [dealKey, setDealKey] = useState(0);
  const [placedNonce, setPlacedNonce] = useState(0);
  const [boardPx, setBoardPx] = useState(344);
  const [traySlotW, setTraySlotW] = useState(104);

  const displayScore = useAnimatedNumber(score);

  const boardGridRef = useRef<HTMLDivElement | null>(null);
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);

  const isClearingRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const bestScoreRef = useRef(bestScore);
  bestScoreRef.current = bestScore;

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Dynamically size the 8x8 board to fit cleanly on every mobile & desktop viewport with zero scroll
  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isCompactH = vh < 680;
      const hudHeight = isCompactH ? 96 : 114;
      const trayHeight = isCompactH ? 124 : 148;
      const verticalPadding = isCompactH ? 24 : 40;
      const framePadding = 24;

      const maxByHeight = vh - hudHeight - trayHeight - verticalPadding - framePadding;
      const maxByWidth = vw - 24 - framePadding;
      const next = Math.max(252, Math.min(480, Math.floor(Math.min(maxByHeight, maxByWidth))));
      setBoardPx(next);

      const totalTrayW = Math.min(vw - 24, next + framePadding);
      setTraySlotW(Math.floor((totalTrayW - 24) / 3));
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Persist active game state cleanly
  useEffect(() => {
    if (clearingCells.length > 0) return;
    saveGameState({
      board,
      tray,
      score,
      streak,
      movesSinceClear,
      bestCombo,
      linesClearedTotal,
      phase,
    });
  }, [board, tray, score, streak, movesSinceClear, bestCombo, linesClearedTotal, phase, clearingCells.length]);

  const cellStep = (boardPx + GRID_GAP) / BOARD_SIZE;
  const boardCellSize = cellStep - GRID_GAP;

  const trayCellSize = useMemo(() => {
    // Fit up to 5x5 comfortably in a tray slot
    const maxDim = Math.max(20, Math.min(traySlotW - 14, boardPx * 0.31));
    return Math.max(15, Math.min(26, Math.floor((maxDim - 8) / 5)));
  }, [traySlotW, boardPx]);

  // Compute which unused tray pieces can currently fit anywhere on the board
  const fitMap = useMemo(() => {
    if (clearingCells.length > 0) return [true, true, true];
    return tray.map((p) => !p.used && canPieceFitAnywhere(board, p.matrix));
  }, [board, tray, clearingCells.length]);

  const addScore = useCallback((delta: number) => {
    if (delta <= 0) return;
    setScore((prev) => {
      const next = prev + delta;
      if (next > bestScoreRef.current) {
        bestScoreRef.current = next;
        setBestScore(next);
        setIsNewBest(true);
        saveBestScore(next);
      }
      return next;
    });
    setScoreBumpKey((k) => k + 1);
  }, []);

  const spawnFloatingText = useCallback(
    (
      text: string,
      xPercent: number,
      yPercent: number,
      color: string,
      size: 'md' | 'lg' | 'xl' = 'lg',
      subText?: string
    ) => {
      const id = `ft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setFloatingTexts((prev) => [
        ...prev.slice(-4),
        { id, text, subText, xPercent, yPercent, color, size },
      ]);
      schedule(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      }, 1100);
    },
    [schedule]
  );

  const showComboBanner = useCallback(
    (title: string, color: string, sub?: string) => {
      if (!title) return;
      const id = Date.now() + Math.random();
      setComboBanner({ id, title, sub, color });
      schedule(() => {
        setComboBanner((curr) => (curr && curr.id === id ? null : curr));
      }, 1180);
    },
    [schedule]
  );

  const triggerShake = useCallback(
    (big: boolean) => {
      const cls = big ? 'anim-shake-lg' : 'anim-shake-sm';
      setShakeClass('');
      requestAnimationFrame(() => {
        setShakeClass(cls);
        schedule(() => setShakeClass(''), big ? 340 : 260);
      });
    },
    [schedule]
  );

  const startNewGame = useCallback(() => {
    clearTimers();
    isClearingRef.current = false;
    sound.playButton();

    const empty = createEmptyBoard();
    const freshTray = generateTray(empty);

    setBoard(empty);
    setTray(freshTray);
    setScore(0);
    setIsNewBest(false);
    setStreak(0);
    setMovesSinceClear(0);
    setBestCombo(0);
    setLinesClearedTotal(0);
    setClearingCells([]);
    setFloatingTexts([]);
    setComboBanner(null);
    setDrag(null);
    setShowRestartConfirm(false);
    setPhase('PLAYING');
    setDealKey((k) => k + 1);
  }, [clearTimers]);

  const computeSnapPosition = useCallback(
    (
      piece: BlockPiece,
      centerX: number,
      centerY: number
    ): { row: number | null; col: number | null; previewClears: LineClearInfo } => {
      const gridEl = boardGridRef.current;
      if (!gridEl) {
        return { row: null, col: null, previewClears: { rows: [], cols: [] } };
      }
      const rect = gridEl.getBoundingClientRect();
      const step = (rect.width + GRID_GAP) / BOARD_SIZE;
      const cell = step - GRID_GAP;

      const rows = piece.matrix.length;
      const cols = piece.matrix[0].length;
      const pieceW = cols * cell + (cols - 1) * GRID_GAP;
      const pieceH = rows * cell + (rows - 1) * GRID_GAP;

      const topLeftX = centerX - pieceW / 2;
      const topLeftY = centerY - pieceH / 2;

      const rawCol = (topLeftX - rect.left) / step;
      const rawRow = (topLeftY - rect.top) / step;

      // Early exit when far outside board bounds
      if (
        rawRow < -1.1 ||
        rawCol < -1.1 ||
        rawRow > BOARD_SIZE - rows + 1.1 ||
        rawCol > BOARD_SIZE - cols + 1.1
      ) {
        return { row: null, col: null, previewClears: { rows: [], cols: [] } };
      }

      const baseR = Math.round(rawRow);
      const baseC = Math.round(rawCol);

      let chosenR: number | null = null;
      let chosenC: number | null = null;

      if (canPlacePiece(board, piece.matrix, baseR, baseC)) {
        chosenR = baseR;
        chosenC = baseC;
      } else {
        // Gentle magnetic snap to closest valid adjacent cell
        let bestDist = 0.78;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = baseR + dr;
            const cc = baseC + dc;
            if (!canPlacePiece(board, piece.matrix, rr, cc)) continue;
            const dist = Math.hypot(rr - rawRow, cc - rawCol);
            if (dist < bestDist) {
              bestDist = dist;
              chosenR = rr;
              chosenC = cc;
            }
          }
        }
      }

      if (chosenR === null || chosenC === null) {
        return { row: null, col: null, previewClears: { rows: [], cols: [] } };
      }

      return {
        row: chosenR,
        col: chosenC,
        previewClears: simulateCompletedLines(board, piece, chosenR, chosenC),
      };
    },
    [board]
  );

  const finalizePlacement = useCallback(
    (pieceIndex: number, piece: BlockPiece, row: number, col: number) => {
      const nextPlacedId = placedNonce + 1;
      setPlacedNonce(nextPlacedId);

      const boardAfterPlace = placePieceOnBoard(board, piece, row, col, nextPlacedId);
      const nextTrayBase = tray.map((p, i) => (i === pieceIndex ? { ...p, used: true } : p));

      setBoard(boardAfterPlace);
      setTray(nextTrayBase);
      sound.playPlace();

      // Points for placing the block
      const placePoints = piece.cellCount * 10;
      addScore(placePoints);

      const completed = getCompletedLines(boardAfterPlace);
      const lineCount = completed.rows.length + completed.cols.length;

      const checkRefillAndGameOver = (finalBoard: BoardGrid) => {
        const allUsed = nextTrayBase.every((p) => p.used);
        let activeTray = nextTrayBase;

        if (allUsed) {
          activeTray = generateTray(finalBoard);
          setTray(activeTray);
          setDealKey((k) => k + 1);
          sound.playTrayRefill();
        }

        if (!hasAnyValidMove(finalBoard, activeTray)) {
          schedule(() => {
            sound.playGameOver();
            setPhase('GAME_OVER');
          }, GAME_OVER_DELAY_MS);
        }
      };

      if (lineCount > 0) {
        isClearingRef.current = true;

        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setMovesSinceClear(0);
        setBestCombo((b) => Math.max(b, nextStreak));
        setLinesClearedTotal((t) => t + lineCount);

        const { points: clearPoints, isMulti } = calculateLineClearScore(
          lineCount,
          nextStreak
        );
        addScore(clearPoints);

        // Compute blast center for floating text
        const centerR =
          completed.rows.length > 0
            ? completed.rows.reduce((a, b) => a + b, 0) / completed.rows.length + 0.5
            : row + piece.matrix.length / 2;
        const centerC =
          completed.cols.length > 0
            ? completed.cols.reduce((a, b) => a + b, 0) / completed.cols.length + 0.5
            : col + piece.matrix[0].length / 2;

        const themeColor = BLOCK_COLORS[piece.colorId].glow;
        const xPct = Math.max(18, Math.min(82, (centerC / BOARD_SIZE) * 100));
        const yPct = Math.max(18, Math.min(82, (centerR / BOARD_SIZE) * 100));

        spawnFloatingText(
          `+${clearPoints}`,
          xPct,
          yPct,
          nextStreak >= 2 || isMulti ? '#FDE047' : '#FFFFFF',
          lineCount >= 2 || nextStreak >= 2 ? 'xl' : 'lg',
          nextStreak >= 2 ? `कंबो x${nextStreak}` : undefined
        );

        const hindiTitle = getComboHindiTitle(lineCount, nextStreak);
        if (hindiTitle) {
          showComboBanner(
            hindiTitle,
            lineCount >= 3 ? '#FDE047' : themeColor,
            nextStreak >= 2 ? `कंबो x${nextStreak}` : undefined
          );
        }

        // Gather clearing cells with staggered wave delay
        const rowSet = new Set(completed.rows);
        const colSet = new Set(completed.cols);
        const toClear: ClearingCell[] = [];

        for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
            if (!rowSet.has(r) && !colSet.has(c)) continue;
            const cell = boardAfterPlace[r][c];
            if (!cell) continue;
            const distFromDrop = Math.hypot(r - row, c - col);
            toClear.push({
              row: r,
              col: c,
              colorId: cell.colorId,
              delayMs: Math.round(Math.min(110, distFromDrop * 16)),
            });
          }
        }

        setClearingCells(toClear);
        sound.playClear(lineCount, nextStreak);
        triggerShake(lineCount >= 2 || nextStreak >= 3);

        // Emit crisp canvas flash beams, expanding combo rings & bursting particles
        completed.rows.forEach((r) => {
          particleRef.current?.flashLine('row', r, themeColor);
        });
        completed.cols.forEach((c) => {
          particleRef.current?.flashLine('col', c, themeColor);
        });
        if (lineCount >= 2 || nextStreak >= 3) {
          particleRef.current?.burstRing(
            centerC / BOARD_SIZE,
            centerR / BOARD_SIZE,
            lineCount >= 3 ? '#FDE047' : themeColor,
            Math.min(1.55, 0.9 + lineCount * 0.22)
          );
        }
        toClear.forEach((cell) => {
          particleRef.current?.burstCell(
            (cell.col + 0.5) / BOARD_SIZE,
            (cell.row + 0.5) / BOARD_SIZE,
            cell.colorId,
            lineCount >= 2 ? 7 : 5
          );
        });

        schedule(() => {
          const clearedBoard = clearLinesFromBoard(boardAfterPlace, completed);
          setBoard(clearedBoard);
          setClearingCells([]);
          isClearingRef.current = false;

          // Bonus for clearing the entire board!
          if (isBoardEmpty(clearedBoard)) {
            addScore(500);
            sound.playAllClear();
            particleRef.current?.burstRing(0.5, 0.5, '#4ADE80', 1.65);
            particleRef.current?.burstConfetti();
            showComboBanner('बोर्ड साफ़!', '#4ADE80', '+500 बोनस');
          }

          checkRefillAndGameOver(clearedBoard);
        }, CLEAR_DURATION_MS);
      } else {
        // Track streak expiration cleanly (reset after 3 non-clearing moves)
        const nextMisses = movesSinceClear + 1;
        if (nextMisses >= 3) {
          setStreak(0);
          setMovesSinceClear(0);
        } else {
          setMovesSinceClear(nextMisses);
        }

        const xPct = ((col + piece.matrix[0].length / 2) / BOARD_SIZE) * 100;
        const yPct = ((row + piece.matrix.length / 2) / BOARD_SIZE) * 100;
        spawnFloatingText(`+${placePoints}`, xPct, yPct, '#E0F2FE', 'md');

        checkRefillAndGameOver(boardAfterPlace);
      }
    },
    [
      placedNonce,
      board,
      tray,
      streak,
      movesSinceClear,
      addScore,
      schedule,
      spawnFloatingText,
      showComboBanner,
      triggerShake,
    ]
  );

  const handlePiecePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, pieceIndex: number) => {
      if (phase !== 'PLAYING' || isClearingRef.current || showRestartConfirm) return;
      const piece = tray[pieceIndex];
      if (!piece || piece.used) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      e.preventDefault();
      sound.unlock();
      sound.playPickup();

      // Offset piece upward on touch screens so thumb doesn't cover the target cells
      const offsetY =
        e.pointerType === 'touch' ? Math.max(78, Math.round(boardCellSize * 2.15)) : 0;

      const snap = computeSnapPosition(piece, e.clientX, e.clientY - offsetY);

      setDrag({
        pieceIndex,
        piece,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        x: e.clientX,
        y: e.clientY,
        offsetY,
        snapRow: snap.row,
        snapCol: snap.col,
        previewClears: snap.previewClears,
      });
    },
    [phase, showRestartConfirm, tray, boardCellSize, computeSnapPosition]
  );

  // Global pointer move & release listeners while dragging
  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      e.preventDefault();
      const snap = computeSnapPosition(drag.piece, e.clientX, e.clientY - drag.offsetY);
      setDrag((curr) =>
        curr && curr.pointerId === e.pointerId
          ? {
              ...curr,
              x: e.clientX,
              y: e.clientY,
              snapRow: snap.row,
              snapCol: snap.col,
              previewClears: snap.previewClears,
            }
          : curr
      );
    };

    const handleEnd = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      const snap = computeSnapPosition(drag.piece, e.clientX, e.clientY - drag.offsetY);
      const { pieceIndex, piece } = drag;
      setDrag(null);

      if (snap.row !== null && snap.col !== null) {
        finalizePlacement(pieceIndex, piece, snap.row, snap.col);
      } else {
        // Only play invalid tone if dropped near/over the board (not casually returned to tray)
        const gridRect = boardGridRef.current?.getBoundingClientRect();
        const overBoard =
          gridRect &&
          e.clientY - drag.offsetY <= gridRect.bottom + 18 &&
          e.clientY - drag.offsetY >= gridRect.top - 18 &&
          e.clientX >= gridRect.left - 18 &&
          e.clientX <= gridRect.right + 18;
        if (overBoard) {
          sound.playInvalid();
        }
      }
    };

    const handleCancel = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      setDrag(null);
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [drag, computeSnapPosition, finalizePlacement]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = sound.toggleMute();
    setMuted(nextMuted);
  }, []);

  // Keyboard shortcuts for convenience on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 'Escape' && showRestartConfirm) {
        sound.playButton();
        setShowRestartConfirm(false);
      } else if ((e.key === 'Enter' || e.key === ' ') && phase === 'GAME_OVER') {
        e.preventDefault();
        startNewGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMute, showRestartConfirm, phase, startNewGame]);

  const handleRestartButton = () => {
    sound.playButton();
    if (score === 0 || phase === 'GAME_OVER') {
      startNewGame();
    } else {
      setShowRestartConfirm(true);
    }
  };

  // Precompute lookup maps for fast 8x8 cell rendering
  const ghostSet = useMemo(() => {
    const set = new Set<string>();
    if (!drag || drag.snapRow === null || drag.snapCol === null) return set;
    for (let r = 0; r < drag.piece.matrix.length; r++) {
      for (let c = 0; c < drag.piece.matrix[r].length; c++) {
        if (drag.piece.matrix[r][c]) {
          set.add(`${drag.snapRow + r},${drag.snapCol + c}`);
        }
      }
    }
    return set;
  }, [drag]);

  const previewRowSet = useMemo(
    () => new Set(drag?.previewClears.rows ?? []),
    [drag?.previewClears.rows]
  );
  const previewColSet = useMemo(
    () => new Set(drag?.previewClears.cols ?? []),
    [drag?.previewClears.cols]
  );

  // Near-miss glow: rows/columns exactly 1 cell away from clearing
  const nearMiss = useMemo(() => {
    if (phase !== 'PLAYING' || clearingCells.length > 0) {
      return { rows: [] as number[], cols: [] as number[], targetCells: new Set<string>() };
    }
    return getNearMissLines(board);
  }, [board, phase, clearingCells.length]);

  const nearMissRowSet = useMemo(() => new Set(nearMiss.rows), [nearMiss.rows]);
  const nearMissColSet = useMemo(() => new Set(nearMiss.cols), [nearMiss.cols]);

  const clearingMap = useMemo(() => {
    const map = new Map<string, ClearingCell>();
    for (const c of clearingCells) {
      map.set(`${c.row},${c.col}`, c);
    }
    return map;
  }, [clearingCells]);

  const allBoardEmpty = useMemo(
    () => score === 0 && isBoardEmpty(board),
    [score, board]
  );

  const frameSize = boardPx + 20;

  return (
    <div className="app-bg relative h-dvh w-full flex flex-col items-center justify-between px-3 py-3 sm:py-4 overflow-hidden touch-none">
      {/* Subtle ambient background accent shapes for wide desktop presence */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden opacity-20"
        aria-hidden="true"
      >
        <div className="hidden lg:block absolute top-16 left-[10%] w-24 h-24 rounded-3xl bg-sky-500/20 rotate-12" />
        <div className="hidden lg:block absolute bottom-24 left-[14%] w-16 h-16 rounded-2xl bg-amber-400/20 -rotate-12" />
        <div className="hidden lg:block absolute top-28 right-[11%] w-20 h-20 rounded-3xl bg-pink-500/20 -rotate-6" />
        <div className="hidden lg:block absolute bottom-20 right-[12%] w-28 h-28 rounded-3xl bg-emerald-400/15 rotate-12" />
      </div>

      {/* Top Hindi Header & Big Score Display */}
      <header
        className="relative z-10 w-full flex flex-col items-center shrink-0"
        style={{ maxWidth: Math.max(frameSize, 320) }}
      >
        {/* Top Row: Title + Sound + Restart */}
        <div className="w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon.svg"
              alt=""
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg shrink-0 shadow-sm"
            />
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
              रंग धमाका
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'आवाज़ चालू करें' : 'आवाज़ बंद करें'}
              title={muted ? 'आवाज़ चालू करें' : 'आवाज़ बंद करें'}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 active:scale-95 text-sky-100 flex items-center justify-center transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={handleRestartButton}
              aria-label="नया खेल"
              title="नया खेल"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 active:scale-95 text-sky-100 flex items-center justify-center transition cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Score Row: Big primary score + Best Score + Active Combo Streak */}
        <div className="w-full mt-1.5 flex items-end justify-between px-1">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-sky-200/75 leading-none">
              स्कोर
            </span>
            <div
              key={scoreBumpKey}
              className={`text-4xl sm:text-5xl font-extrabold tabular-nums leading-[1.02] text-white drop-shadow-[0_3px_12px_rgba(56,189,248,0.3)] ${
                score > 0 ? 'anim-score-bump' : ''
              }`}
            >
              {displayScore.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="flex items-end gap-4">
            {streak >= 2 && (
              <div className="flex flex-col items-end pb-0.5">
                <span className="text-xs font-semibold text-orange-200/80 leading-none">
                  कंबो
                </span>
                <div className="flex items-center gap-1 text-xl sm:text-2xl font-extrabold tabular-nums text-amber-300 leading-tight">
                  <Flame className="w-5 h-5 text-orange-400 fill-orange-400" />
                  <span>x{streak}</span>
                </div>
                <div
                  className="flex items-center gap-1 mt-0.5"
                  aria-label={`कंबो बचे मौके: ${3 - movesSinceClear}`}
                >
                  {[0, 1, 2].map((pip) => {
                    const active = pip < 3 - movesSinceClear;
                    return (
                      <span
                        key={pip}
                        className={`h-1 w-2.5 rounded-full transition-colors duration-200 ${
                          active ? 'bg-amber-400' : 'bg-white/20'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col items-end pb-0.5">
              <span className="text-xs font-semibold text-amber-200/75 leading-none">
                सर्वश्रेष्ठ
              </span>
              <div className="flex items-center gap-1.5 text-xl sm:text-2xl font-extrabold tabular-nums text-amber-300 leading-tight">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
                <span>{bestScore.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Center 8x8 Board Arena */}
      <main className="relative z-10 flex flex-col items-center justify-center flex-1 w-full min-h-0">
        <div
          ref={boardContainerRef}
          className={`relative rounded-[22px] p-[10px] bg-[#0e1a36] border-2 border-[#2a4075] shadow-[0_18px_45px_rgba(0,0,0,0.52),inset_0_2px_10px_rgba(0,0,0,0.45)] ${shakeClass}`}
          style={{
            width: frameSize,
            height: frameSize,
          }}
        >
          {/* Inner grid wrapper so near-miss glow & ParticleCanvas align pixel-exact with the 8x8 cells */}
          <div className="relative w-full h-full">
            {/* Warm golden near-miss shimmer strips behind 7/8 rows & columns */}
            {nearMiss.rows
              .filter((r) => !previewRowSet.has(r))
              .map((r) => (
                <div
                  key={`nm-r-${r}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 rounded-[9px] anim-near-miss-strip"
                  style={{
                    top: r * cellStep - 1,
                    height: boardCellSize + 2,
                    background:
                      'linear-gradient(90deg, rgba(251,191,36,0.08) 0%, rgba(251,191,36,0.34) 50%, rgba(251,191,36,0.08) 100%)',
                    boxShadow: '0 0 16px rgba(251, 191, 36, 0.35)',
                  }}
                />
              ))}
            {nearMiss.cols
              .filter((c) => !previewColSet.has(c))
              .map((c) => (
                <div
                  key={`nm-c-${c}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 rounded-[9px] anim-near-miss-strip"
                  style={{
                    left: c * cellStep - 1,
                    width: boardCellSize + 2,
                    background:
                      'linear-gradient(180deg, rgba(251,191,36,0.08) 0%, rgba(251,191,36,0.34) 50%, rgba(251,191,36,0.08) 100%)',
                    boxShadow: '0 0 16px rgba(251, 191, 36, 0.35)',
                  }}
                />
              ))}

            {/* 8x8 Grid */}
            <div
              ref={boardGridRef}
              className="grid w-full h-full relative"
              style={{
                gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${BOARD_SIZE}, 1fr)`,
                gap: GRID_GAP,
              }}
            >
              {board.flatMap((row, r) =>
                row.map((cell, c) => {
                  const key = `${r},${c}`;
                  const isGhost = ghostSet.has(key);
                  const clearing = clearingMap.get(key);
                  const isPreviewLine = previewRowSet.has(r) || previewColSet.has(c);
                  const isNearMissLine =
                    !isPreviewLine && (nearMissRowSet.has(r) || nearMissColSet.has(c));
                  const isNearMissTarget =
                    !isPreviewLine && nearMiss.targetCells.has(key);

                  if (clearing) {
                    return (
                      <div key={key} className="relative w-full h-full rounded-[7px] bg-[#16274e]">
                        <div
                          className="w-full h-full anim-cell-blast"
                          style={{ animationDelay: `${clearing.delayMs}ms` }}
                        >
                          <BlockTile colorId={clearing.colorId} />
                        </div>
                      </div>
                    );
                  }

                  if (cell) {
                    return (
                      <div key={key} className="relative w-full h-full">
                        <BlockTile
                          key={`${key}-${cell.placedId ?? 0}`}
                          colorId={cell.colorId}
                          previewGlow={isPreviewLine}
                          nearMiss={isNearMissLine}
                          dimmed={phase === 'GAME_OVER'}
                          className={
                            cell.placedId && cell.placedId === placedNonce
                              ? 'anim-block-pop'
                              : ''
                          }
                        />
                      </div>
                    );
                  }

                  if (isGhost && drag) {
                    return (
                      <div
                        key={key}
                        className="relative w-full h-full rounded-[7px] bg-[#16274e]"
                      >
                        <BlockTile colorId={drag.piece.colorId} ghost />
                      </div>
                    );
                  }

                  return (
                    <div
                      key={key}
                      className={`w-full h-full rounded-[7px] transition-colors duration-100 ${
                        isNearMissTarget ? 'anim-near-miss-target' : ''
                      }`}
                      style={{
                        background: isPreviewLine
                          ? 'rgba(255, 255, 255, 0.16)'
                          : isNearMissTarget
                          ? 'rgba(251, 191, 36, 0.2)'
                          : '#16274e',
                        boxShadow: isNearMissTarget
                          ? 'inset 0 0 0 2px rgba(253, 224, 71, 0.9), 0 0 12px rgba(251, 191, 36, 0.45)'
                          : 'inset 0 2px 4px rgba(0, 0, 0, 0.28)',
                      }}
                    />
                  );
                })
              )}
            </div>

            {/* Canvas Particle Overlay */}
            <ParticleCanvas ref={particleRef} />
          </div>

          {/* Floating Score Popups */}
          <div className="pointer-events-none absolute inset-0 z-30 overflow-visible">
            {floatingTexts.map((ft) => (
              <div
                key={ft.id}
                className="absolute anim-float-score text-center whitespace-nowrap"
                style={{
                  left: `${ft.xPercent}%`,
                  top: `${ft.yPercent}%`,
                  color: ft.color,
                  textShadow: '0 3px 10px rgba(0,0,0,0.65)',
                }}
              >
                <div
                  className={`font-extrabold tabular-nums leading-none ${
                    ft.size === 'xl'
                      ? 'text-4xl'
                      : ft.size === 'lg'
                      ? 'text-3xl'
                      : 'text-xl'
                  }`}
                >
                  {ft.text}
                </div>
                {ft.subText && (
                  <div className="text-sm font-bold text-white leading-tight mt-0.5">
                    {ft.subText}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Big Center Hindi Combo Banner */}
          {comboBanner && (
            <div
              key={comboBanner.id}
              className="pointer-events-none absolute left-1/2 top-[44%] z-40 anim-combo-banner text-center whitespace-nowrap"
            >
              <div
                className="text-3xl sm:text-4xl font-extrabold leading-tight"
                style={{
                  color: comboBanner.color,
                  textShadow:
                    '0 4px 0 rgba(15,23,42,0.9), 0 8px 24px rgba(0,0,0,0.6)',
                }}
              >
                {comboBanner.title}
              </div>
              {comboBanner.sub && (
                <div
                  className="text-base sm:text-lg font-bold text-white leading-none mt-1"
                  style={{ textShadow: '0 2px 8px rgba(0,0,0,0.85)' }}
                >
                  {comboBanner.sub}
                </div>
              )}
            </div>
          )}

          {/* Subtle first-move Hindi instruction inside empty board */}
          {allBoardEmpty && !drag && phase === 'PLAYING' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center">
              <p className="text-base sm:text-lg font-bold text-sky-200/55 leading-snug max-w-[230px]">
                नीचे से ब्लॉक खींचकर बोर्ड पर रखें
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Bottom 3-Piece Dock (Thumb Zone) */}
      <footer
        ref={trayRef}
        className="relative z-10 w-full shrink-0 flex items-center justify-center"
        style={{ maxWidth: Math.max(frameSize, 320) }}
      >
        <div
          className="w-full rounded-[22px] bg-[#0e1a36]/85 border border-white/10 shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)] px-2 py-2.5 grid grid-cols-3 gap-2 items-center"
          style={{ minHeight: Math.max(110, Math.min(138, trayCellSize * 5 + 32)) }}
        >
          {tray.map((piece, idx) => {
            const isBeingDragged = drag?.pieceIndex === idx;
            const canFit = fitMap[idx];

            return (
              <div
                key={piece.id}
                onPointerDown={(e) => handlePiecePointerDown(e, idx)}
                className={`relative flex items-center justify-center rounded-2xl h-full min-h-[92px] touch-none select-none transition-all duration-150 ${
                  isBeingDragged
                    ? 'pointer-events-none bg-white/5 ring-1 ring-white/15'
                    : piece.used
                    ? 'pointer-events-none'
                    : 'cursor-grab active:cursor-grabbing hover:bg-white/5'
                }`}
                style={{
                  animationDelay: `${idx * 65}ms`,
                }}
              >
                {!piece.used && !isBeingDragged && (
                  <div
                    key={`${piece.id}-${dealKey}`}
                    className={`anim-tray-deal transition-opacity duration-200 ${
                      !canFit && phase === 'PLAYING' ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <PiecePreview
                      piece={piece}
                      cellSize={trayCellSize}
                      gap={3}
                      compact
                      dimmed={!canFit && phase === 'PLAYING'}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </footer>

      {/* Active Dragged Piece Floating Overlay */}
      {drag && (
        <div
          className="pointer-events-none fixed z-50 drop-shadow-[0_16px_28px_rgba(0,0,0,0.52)]"
          style={{
            left: drag.x,
            top: Math.max(44, drag.y - drag.offsetY),
            transform: 'translate(-50%, -50%) scale(1.03)',
            willChange: 'transform, left, top',
          }}
        >
          <PiecePreview
            piece={drag.piece}
            cellSize={boardCellSize}
            gap={GRID_GAP}
          />
        </div>
      )}

      {/* Mid-Game Restart Confirmation Modal */}
      {showRestartConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="anim-modal-in w-full max-w-[300px] rounded-3xl bg-[#192850] border border-white/15 shadow-2xl px-6 py-6 text-center">
            <h2 className="text-2xl font-extrabold text-white">नया खेल शुरू करें?</h2>
            <p className="mt-1.5 text-sm font-medium text-sky-200/80">
              अभी का स्कोर रीसेट हो जाएगा।
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setShowRestartConfirm(false);
                }}
                className="min-h-[46px] rounded-2xl bg-white/12 hover:bg-white/20 text-white font-bold text-base cursor-pointer whitespace-nowrap"
              >
                नहीं
              </button>
              <button
                type="button"
                onClick={startNewGame}
                className="min-h-[46px] rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-bold text-base shadow-[0_4px_0_#15803d] active:translate-y-[2px] cursor-pointer whitespace-nowrap"
              >
                हाँ, खेलें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {phase === 'GAME_OVER' && (
        <GameOverModal
          score={score}
          bestScore={bestScore}
          isNewBest={isNewBest}
          linesClearedTotal={linesClearedTotal}
          bestCombo={bestCombo}
          onRestart={startNewGame}
        />
      )}
    </div>
  );
}

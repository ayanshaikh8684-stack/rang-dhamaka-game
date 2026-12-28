import { memo } from 'react';
import type { BlockPiece } from '../game/types';
import { BlockTile } from './BlockTile';

interface PiecePreviewProps {
  piece: BlockPiece;
  cellSize: number;
  gap: number;
  compact?: boolean;
  dimmed?: boolean;
}

export const PiecePreview = memo(function PiecePreview({
  piece,
  cellSize,
  gap,
  compact = false,
  dimmed = false,
}: PiecePreviewProps) {
  const rows = piece.matrix.length;
  const cols = piece.matrix[0].length;
  const width = cols * cellSize + (cols - 1) * gap;
  const height = rows * cellSize + (rows - 1) * gap;

  return (
    <div
      className="grid shrink-0 pointer-events-none"
      style={{
        width,
        height,
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        gap,
      }}
    >
      {piece.matrix.flatMap((row, r) =>
        row.map((val, c) =>
          val ? (
            <BlockTile
              key={`${r}-${c}`}
              colorId={piece.colorId}
              compact={compact}
              dimmed={dimmed}
            />
          ) : (
            <div key={`${r}-${c}`} className="w-full h-full" />
          )
        )
      )}
    </div>
  );
});

import { memo } from 'react';
import { BLOCK_COLORS } from '../game/pieces';
import type { BlockColorId } from '../game/types';

interface BlockTileProps {
  colorId: BlockColorId;
  className?: string;
  ghost?: boolean;
  previewGlow?: boolean;
  nearMiss?: boolean;
  dimmed?: boolean;
  /** Render crisp smaller bevel radius for mini tray previews */
  compact?: boolean;
}

export const BlockTile = memo(function BlockTile({
  colorId,
  className = '',
  ghost = false,
  previewGlow = false,
  nearMiss = false,
  dimmed = false,
  compact = false,
}: BlockTileProps) {
  const theme = BLOCK_COLORS[colorId];

  if (ghost) {
    return (
      <div
        className={`w-full h-full ${compact ? 'rounded-[4px]' : 'rounded-[7px] sm:rounded-[8px]'} transition-opacity duration-75 ${className}`}
        style={{
          background: theme.ghost,
          boxShadow: `inset 0 0 0 2px ${theme.light}B0, 0 0 10px ${theme.glow}45`,
        }}
      />
    );
  }

  const boxShadow = previewGlow
    ? `0 0 16px ${theme.glow}, 0 0 4px #ffffffaa, inset 0 2px 0 ${theme.light}, inset 0 -3px 0 ${theme.dark}`
    : nearMiss
    ? `0 0 10px rgba(251, 191, 36, 0.55), inset 0 0 0 1.5px rgba(254, 240, 138, 0.8), inset 0 3px 0 ${theme.light}E6, inset 0 -4px 0 ${theme.dark}E6`
    : compact
    ? `inset 0 2px 0 ${theme.light}E0, inset 0 -2px 0 ${theme.dark}E0, 0 2px 4px rgba(0,0,0,0.32)`
    : `inset 0 3px 0 ${theme.light}EB, inset 0 -4px 0 ${theme.dark}EC, inset 2px 0 0 ${theme.light}48, inset -2px 0 0 ${theme.dark}5A, 0 2px 6px rgba(0,0,0,0.36)`;

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${
        compact ? 'rounded-[5px]' : 'rounded-[7px] sm:rounded-[8px]'
      } ${previewGlow ? 'anim-preview-pulse' : ''} ${className}`}
      style={{
        background: theme.base,
        boxShadow,
        filter: dimmed ? 'grayscale(0.55) brightness(0.68)' : undefined,
      }}
    >
      {/* Top glossy facet */}
      <div
        className={`absolute ${
          compact
            ? 'inset-x-[12%] top-[10%] h-[33%] rounded-[2px]'
            : 'inset-x-[10%] top-[8%] h-[35%] rounded-[4px]'
        } pointer-events-none`}
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 100%)',
        }}
      />
      {/* Crisp subtle diagonal corner glint */}
      {!compact && (
        <div
          className="absolute top-[10%] left-[12%] w-[24%] h-[18%] rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 70%)',
          }}
        />
      )}
      {/* Subtle inner bevel frame for authentic juicy arcade block look */}
      {!compact && (
        <div
          className="absolute inset-[16%] rounded-[3px] pointer-events-none"
          style={{
            boxShadow: `inset 0 1px 2px rgba(255,255,255,0.3), inset 0 -1px 2px ${theme.dark}55`,
          }}
        />
      )}
    </div>
  );
});

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { BLOCK_COLORS, COLOR_IDS } from '../game/pieces';
import type { BlockColorId } from '../game/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  gravity: number;
  drag: number;
  shape: 'square' | 'star' | 'circle';
}

interface BlastFlash {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  life: number;
  maxLife: number;
  horizontal: boolean;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ParticleCanvasHandle {
  burstCell: (normX: number, normY: number, colorId: BlockColorId, count?: number) => void;
  flashLine: (type: 'row' | 'col', index: number, color: string) => void;
  burstRing: (normX: number, normY: number, color: string, scale?: number) => void;
  burstConfetti: () => void;
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, size: number) {
  const outer = size * 0.65;
  const inner = size * 0.22;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 4;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export const ParticleCanvas = forwardRef<ParticleCanvasHandle>(function ParticleCanvas(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const flashesRef = useRef<BlastFlash[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const ensureRunning = () => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Draw expanding line-blast shockwave beams with bright white core
      const flashes = flashesRef.current;
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life += dt;
        const t = f.life / f.maxLife;
        if (t >= 1) {
          flashes.splice(i, 1);
          continue;
        }
        const fade = Math.pow(1 - t, 1.8);
        const pad = t * 7;

        ctx.save();
        ctx.globalAlpha = fade * 0.78;
        ctx.fillStyle = f.color;
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.roundRect(f.x - pad, f.y - pad, f.w + pad * 2, f.h + pad * 2, 10);
        ctx.fill();

        // White luminous core streak
        ctx.globalAlpha = fade * 0.92;
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowBlur = 10;
        const coreScale = 0.55 * (1 - t * 0.45);
        if (f.horizontal) {
          const coreH = f.h * coreScale;
          ctx.beginPath();
          ctx.roundRect(f.x, f.y + (f.h - coreH) / 2, f.w, coreH, 6);
          ctx.fill();
        } else {
          const coreW = f.w * coreScale;
          ctx.beginPath();
          ctx.roundRect(f.x + (f.w - coreW) / 2, f.y, coreW, f.h, 6);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw radial shockwave rings on big combos
      const rings = ringsRef.current;
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.life += dt;
        const t = ring.life / ring.maxLife;
        if (t >= 1) {
          rings.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - t, 3);
        const radius = ring.radius + (ring.maxRadius - ring.radius) * ease;
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = Math.max(1.5, 7 * (1 - t));
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw juicy shattering block shards, stars, and sparks
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        const t = p.life / p.maxLife;
        if (t >= 1) {
          particles.splice(i, 1);
          continue;
        }
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        const alpha = Math.max(0, 1 - Math.pow(t, 1.6));
        const scale = 1 - t * 0.52;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        const s = p.size * scale;
        if (p.shape === 'square') {
          ctx.beginPath();
          ctx.roundRect(-s / 2, -s / 2, s, s, Math.max(2, s * 0.28));
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.48)';
          ctx.fillRect(-s * 0.34, -s * 0.36, s * 0.68, s * 0.22);
        } else if (p.shape === 'star') {
          drawFourPointStar(ctx, s * 1.15);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0 || flashes.length > 0 || rings.length > 0) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  useImperativeHandle(ref, () => ({
    burstCell(normX: number, normY: number, colorId: BlockColorId, count = 6) {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = normX * rect.width;
      const cy = normY * rect.height;
      const theme = BLOCK_COLORS[colorId];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 240;
        const isStar = i === count - 1;
        const isDot = i === count - 2;
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 14,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 75,
          size: isStar ? 10 + Math.random() * 5 : isDot ? 5 + Math.random() * 4 : 7 + Math.random() * 8,
          color: isStar ? '#FEF08A' : isDot ? '#FFFFFF' : i % 2 === 0 ? theme.glow : theme.light,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.34,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 15,
          gravity: isStar ? 180 : isDot ? 250 : 540,
          drag: 0.96,
          shape: isStar ? 'star' : isDot ? 'circle' : 'square',
        });
      }
      ensureRunning();
    },

    flashLine(type: 'row' | 'col', index: number, color: string) {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const stepX = rect.width / 8;
      const stepY = rect.height / 8;
      flashesRef.current.push({
        x: type === 'row' ? 0 : index * stepX + 1,
        y: type === 'row' ? index * stepY + 1 : 0,
        w: type === 'row' ? rect.width : stepX - 2,
        h: type === 'row' ? stepY - 2 : rect.height,
        color,
        life: 0,
        maxLife: 0.36,
        horizontal: type === 'row',
      });
      ensureRunning();
    },

    burstRing(normX: number, normY: number, color: string, scale = 1) {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      ringsRef.current.push({
        x: normX * rect.width,
        y: normY * rect.height,
        radius: 10,
        maxRadius: Math.min(rect.width, rect.height) * 0.28 * scale,
        color,
        life: 0,
        maxLife: 0.42,
      });
      ensureRunning();
    },

    burstConfetti() {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      for (let i = 0; i < 56; i++) {
        const colorId = COLOR_IDS[i % COLOR_IDS.length];
        const theme = BLOCK_COLORS[colorId];
        particlesRef.current.push({
          x: rect.width * (0.15 + Math.random() * 0.7),
          y: rect.height * 0.48,
          vx: (Math.random() - 0.5) * 380,
          vy: -190 - Math.random() * 290,
          size: 8 + Math.random() * 8,
          color: i % 5 === 0 ? '#FFFFFF' : i % 4 === 0 ? '#FDE047' : theme.glow,
          life: 0,
          maxLife: 0.85 + Math.random() * 0.5,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 16,
          gravity: 470,
          drag: 0.975,
          shape: i % 4 === 0 ? 'star' : 'square',
        });
      }
      ensureRunning();
    },
  }));

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 w-full h-full"
      aria-hidden="true"
    />
  );
});

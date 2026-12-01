import { gsap } from 'gsap';
import React, { useEffect, useRef } from 'react';

export interface CrowdCanvasProps {
  src?: string;
  rows?: number;
  cols?: number;
  className?: string;
}

const DEFAULT_SPRITE_SRC =
  'https://cdn.21st.dev/assets/localized/abdb8990a7bef8c2f5af3e45f0a3c969c4b0603fba8be92e81347de4ea4e1ed7.png';

function createFallbackSpriteSheet(rows: number, cols: number): HTMLCanvasElement {
  const cellW = 120;
  const cellH = 220;
  const offscreen = document.createElement('canvas');
  offscreen.width = rows * cellW;
  offscreen.height = cols * cellH;
  const octx = offscreen.getContext('2d');
  if (!octx) return offscreen;

  const shirtColors = ['#1e293b', '#047857', '#334155', '#0f766e', '#475569', '#065f46'];
  const skinTones = ['#d99b66', '#b87a4b', '#e5b282', '#8c5832'];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = r * cellW + cellW / 2;
      const topY = c * cellH + 34;
      const shirt = shirtColors[(r + c) % shirtColors.length];
      const skin = skinTones[(r * 3 + c) % skinTones.length];
      const stride = ((r + c) % 3) * 4 - 4;

      // Head
      octx.fillStyle = skin;
      octx.beginPath();
      octx.arc(cx, topY + 22, 16, 0, Math.PI * 2);
      octx.fill();

      // Hair
      octx.fillStyle = '#0f172a';
      octx.beginPath();
      octx.arc(cx, topY + 17, 16, Math.PI, Math.PI * 2);
      octx.fill();

      // Torso
      octx.fillStyle = shirt;
      octx.beginPath();
      octx.roundRect(cx - 20, topY + 42, 40, 68, 12);
      octx.fill();

      // Legs
      octx.strokeStyle = '#1e293b';
      octx.lineWidth = 10;
      octx.lineCap = 'round';
      octx.beginPath();
      octx.moveTo(cx - 9, topY + 108);
      octx.lineTo(cx - 12 + stride, topY + 168);
      octx.moveTo(cx + 9, topY + 108);
      octx.lineTo(cx + 12 - stride, topY + 168);
      octx.stroke();
    }
  }

  return offscreen;
}

export const CrowdCanvas: React.FC<CrowdCanvasProps> = ({
  src = DEFAULT_SPRITE_SRC,
  rows = 15,
  cols = 7,
  className = 'block h-full w-full',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isDisposed = false;

    const randomRange = (min: number, max: number) => min + Math.random() * (max - min);
    const randomIndex = <T,>(array: T[]) => (randomRange(0, array.length) | 0);
    const removeFromArray = <T,>(array: T[], i: number): T => array.splice(i, 1)[0];
    const removeItemFromArray = <T,>(array: T[], item: T) => {
      const idx = array.indexOf(item);
      if (idx !== -1) removeFromArray(array, idx);
    };
    const removeRandomFromArray = <T,>(array: T[]): T =>
      removeFromArray(array, randomIndex(array));

    type Peep = {
      source: CanvasImageSource;
      rect: number[];
      width: number;
      height: number;
      x: number;
      y: number;
      anchorY: number;
      scaleX: number;
      walk: gsap.core.Timeline | null;
      render: (context: CanvasRenderingContext2D) => void;
    };

    const stage = { width: 0, height: 0 };
    const allPeeps: Peep[] = [];
    const availablePeeps: Peep[] = [];
    const crowd: Peep[] = [];

    const resetPeep = (peep: Peep) => {
      const direction = Math.random() > 0.5 ? 1 : -1;
      const maxOffset = Math.max(40, stage.height * 0.45);
      const offsetY = 20 - maxOffset * gsap.parseEase('power2.in')(Math.random());
      const startY = Math.max(8, stage.height - peep.height + offsetY);
      let startX: number;
      let endX: number;

      if (direction === 1) {
        startX = -peep.width;
        endX = stage.width + peep.width;
        peep.scaleX = 1;
      } else {
        startX = stage.width + peep.width;
        endX = -peep.width;
        peep.scaleX = -1;
      }

      peep.x = startX;
      peep.y = startY;
      peep.anchorY = startY;

      return { startX, startY, endX };
    };

    const normalWalk = (peep: Peep, props: { startX: number; startY: number; endX: number }) => {
      const { startY, endX } = props;
      const xDuration = 10;
      const yDuration = 0.25;

      const tl = gsap.timeline();
      tl.timeScale(randomRange(0.5, 1.5));
      tl.to(
        peep,
        {
          duration: xDuration,
          x: endX,
          ease: 'none',
        },
        0
      );
      tl.to(
        peep,
        {
          duration: yDuration,
          repeat: Math.floor(xDuration / yDuration),
          yoyo: true,
          y: startY - 8,
        },
        0
      );

      return tl;
    };

    const createPeep = (source: CanvasImageSource, rect: number[], scaleFactor: number): Peep => {
      const peep: Peep = {
        source,
        rect,
        width: rect[2] * scaleFactor,
        height: rect[3] * scaleFactor,
        x: 0,
        y: 0,
        anchorY: 0,
        scaleX: 1,
        walk: null,
        render: (context: CanvasRenderingContext2D) => {
          context.save();
          context.translate(peep.x, peep.y);
          context.scale(peep.scaleX, 1);
          context.drawImage(
            peep.source,
            peep.rect[0],
            peep.rect[1],
            peep.rect[2],
            peep.rect[3],
            0,
            0,
            peep.width,
            peep.height
          );
          context.restore();
        },
      };
      return peep;
    };

    const addPeepToCrowd = () => {
      if (availablePeeps.length === 0) return null;
      const peep = removeRandomFromArray(availablePeeps);
      const props = resetPeep(peep);
      const walk = normalWalk(peep, props);

      walk.eventCallback('onComplete', () => {
        if (isDisposed) return;
        removeItemFromArray(crowd, peep);
        availablePeeps.push(peep);
        addPeepToCrowd();
      });

      peep.walk = walk;
      crowd.push(peep);
      crowd.sort((a, b) => a.anchorY - b.anchorY);
      return peep;
    };

    const initCrowd = () => {
      const cap = Math.min(availablePeeps.length, 48);
      for (let i = 0; i < cap; i++) {
        const p = addPeepToCrowd();
        if (p?.walk) {
          p.walk.progress(Math.random());
        }
      }
    };

    const renderFrame = () => {
      if (!canvas || isDisposed) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      const dpr = window.devicePixelRatio || 1;
      ctx.scale(dpr, dpr);
      for (let i = 0; i < crowd.length; i++) {
        crowd[i].render(ctx);
      }
      ctx.restore();
    };

    const resize = () => {
      if (!canvas || isDisposed) return;
      const dpr = window.devicePixelRatio || 1;
      stage.width = canvas.clientWidth;
      stage.height = canvas.clientHeight;
      canvas.width = Math.max(1, stage.width * dpr);
      canvas.height = Math.max(1, stage.height * dpr);

      crowd.forEach((peep) => {
        if (peep.walk) peep.walk.kill();
      });

      crowd.length = 0;
      availablePeeps.length = 0;
      availablePeeps.push(...allPeeps);
      initCrowd();
    };

    const startWithSource = (source: CanvasImageSource, naturalW: number, naturalH: number) => {
      if (isDisposed) return;
      const total = rows * cols;
      const rectWidth = naturalW / rows;
      const rectHeight = naturalH / cols;
      const targetHeight = 165;
      const scaleFactor = rectHeight > 0 ? Math.min(1, targetHeight / rectHeight) : 0.75;

      allPeeps.length = 0;
      for (let i = 0; i < total; i++) {
        const rect = [
          (i % rows) * rectWidth,
          ((i / rows) | 0) * rectHeight,
          rectWidth,
          rectHeight,
        ];
        const peep = createPeep(source, rect, scaleFactor);
        // Ensure `render` references the created peep object cleanly
        peep.render = (context: CanvasRenderingContext2D) => {
          context.save();
          context.translate(peep.x, peep.y);
          context.scale(peep.scaleX, 1);
          context.drawImage(
            peep.source,
            peep.rect[0],
            peep.rect[1],
            peep.rect[2],
            peep.rect[3],
            0,
            0,
            peep.width,
            peep.height
          );
          context.restore();
        };
        allPeeps.push(peep);
      }

      resize();
      gsap.ticker.add(renderFrame);
    };

    const img = document.createElement('img');
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        startWithSource(img, img.naturalWidth, img.naturalHeight);
      } else {
        const fallback = createFallbackSpriteSheet(rows, cols);
        startWithSource(fallback, fallback.width, fallback.height);
      }
    };
    img.onerror = () => {
      const fallback = createFallbackSpriteSheet(rows, cols);
      startWithSource(fallback, fallback.width, fallback.height);
    };
    img.src = src;

    const handleResize = () => resize();
    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      gsap.ticker.remove(renderFrame);
      crowd.forEach((peep) => {
        if (peep.walk) peep.walk.kill();
      });
    };
  }, [src, rows, cols]);

  return <canvas ref={canvasRef} className={className} />;
};

export interface Skiper39Props {
  title?: string;
  subtitle?: string;
  className?: string;
}

export const Skiper39: React.FC<Skiper39Props> = ({
  title,
  subtitle,
  className = '',
}) => {
  return (
    <div className={`relative flex flex-col overflow-hidden bg-white text-[#141414] ${className}`}>
      {(title || subtitle) && (
        <div className="relative z-10 px-6 pt-8 pb-4 text-center sm:px-10">
          {title && (
            <h2 className="font-editorial text-2xl font-normal tracking-tight text-[#111] sm:text-4xl text-balance">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">{subtitle}</p>
          )}
        </div>
      )}

      {/* Dedicated non-overlapping lower stage for the walking crowd canvas */}
      <div className="relative h-[300px] w-full sm:h-[360px]">
        <CrowdCanvas src={DEFAULT_SPRITE_SRC} rows={15} cols={7} className="block h-full w-full" />
      </div>
    </div>
  );
};

export default Skiper39;

import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import type { LetterEntry } from '@vanvui/phonics-engine';
import { CheckCircle2, RotateCcw, Volume2 } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

interface LetterTracingCanvasProps {
  letter: LetterEntry;
  onComplete?: () => void;
}

/**
 * Forgiving pointer-capture crayon tracing canvas built for 3–6yo fine motor skills.
 * Uses `touch-action: none` so mobile browsers never scroll while the child draws.
 */
export function LetterTracingCanvas({ letter, onComplete }: LetterTracingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const strokeDistanceRef = useRef(0);
  const [progressPct, setProgressPct] = useState(0);
  const [completed, setCompleted] = useState(false);

  const TARGET_DISTANCE = 260;

  useEffect(() => {
    resetCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter.id]);

  function resetCanvas() {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    strokeDistanceRef.current = 0;
    setProgressPct(0);
    setCompleted(false);
  }

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPtRef.current = pt;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#E25A42';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    audioEngine.playWoodTap(520);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !lastPtRef.current) return;
    const pt = getPoint(e);
    const prev = lastPtRef.current;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (dist < 1.5) return;

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#E25A42';
      ctx.lineWidth = 24;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }

    lastPtRef.current = pt;
    strokeDistanceRef.current += dist;
    const pct = Math.min(100, Math.round((strokeDistanceRef.current / TARGET_DISTANCE) * 100));
    setProgressPct(pct);

    if (pct >= 100 && !completed) {
      setCompleted(true);
      audioEngine.playCelebrationChime();
      void audioEngine.playClipOrSpeak(`letters/${letter.id}`, letter.isolatedSpeech);
      onComplete?.();
    }
  }

  function handlePointerUp() {
    drawingRef.current = false;
    lastPtRef.current = null;
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-64 w-64 sm:h-72 sm:w-72 overflow-hidden rounded-3xl border-2 border-dashed border-coral/35 bg-card shadow-craft-md">
        {/* Primary-school crosshair guide lines (Mobbin Duolingo Trace pattern) */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <line x1="0" y1="50" x2="100" y2="50" stroke="#D8CEC0" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1="50" y1="0" x2="50" y2="100" stroke="#D8CEC0" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1="0" y1="78" x2="100" y2="78" stroke="#E5D9C8" strokeWidth="1" />
          {/* Ghost guide letter */}
          <text
            x="50"
            y="72"
            textAnchor="middle"
            className="font-display font-extrabold"
            style={{ fontSize: '68px', fill: 'rgba(44, 33, 27, 0.08)' }}
          >
            {letter.letter}
          </text>
          {/* Dotted directional guide path */}
          {letter.traceStrokes.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="rgba(40, 116, 197, 0.34)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="4 5"
            />
          ))}
          {/* Friendly starting dot */}
          <circle cx={letter.traceStart[0]} cy={letter.traceStart[1]} r="5" fill="#2F9B65" />
        </svg>

        <canvas
          ref={canvasRef}
          width={320}
          height={320}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          aria-label={`Bảng tập tô ${letter.isolatedSpeech}`}
          className="relative z-10 h-full w-full cursor-crosshair"
        />

        {completed ? (
          <div className="pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-bamboo px-3 py-1 font-display text-xs font-bold text-primary-foreground shadow-craft-sm">
            <CheckCircle2 className="h-4 w-4" />
            <span>Đẹp quá!</span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void audioEngine.playClipOrSpeak(`letters/${letter.id}`, letter.isolatedSpeech)}
        >
          <Volume2 className="h-4 w-4" />
          <span>Nghe {letter.isolatedSpeech}</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={resetCanvas}>
          <RotateCcw className="h-4 w-4" />
          <span>Tô lại ({progressPct}%)</span>
        </Button>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';

export function ProgressRing({
  percent,
  size = 84,
  stroke = 7,
  label,
  sublabel,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label: string;
  sublabel?: string;
}) {
  const safe = Math.min(100, Math.max(0, Math.round(percent)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (safe / 100) * c;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--primary-soft)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono tabular-nums text-lg font-semibold text-[var(--ink)]">
            {label}
          </span>
        </div>
      </div>
      {sublabel && (
        <span className="text-xs text-[var(--ink-muted)] mt-2 tabular-nums">{sublabel}</span>
      )}
    </div>
  );
}

export function WaterGlass({
  cups,
  goal,
  onChange,
}: {
  cups: number;
  goal: number;
  onChange: (next: number) => void;
}) {
  const pct = Math.min(100, Math.max(0, Math.round((cups / Math.max(1, goal)) * 100)));

  return (
    <div className="flex items-center gap-4">
      {/* Tapered minimalist burgundy water glass matching the video */}
      <div className="relative w-14 h-20 flex items-end justify-center shrink-0">
        <div className="relative w-12 h-20 border-2 border-[var(--line-strong)] border-t-0 rounded-b-xl overflow-hidden bg-[var(--surface-soft)]">
          <div
            className="absolute bottom-0 left-0 right-0 transition-all duration-300"
            style={{
              height: `${pct}%`,
              background:
                'linear-gradient(to top, var(--primary) 0%, var(--primary-muted) 100%)',
            }}
          />
        </div>
      </div>

      <div className="flex flex-col">
        <span className="font-editorial text-xl font-medium text-[var(--ink)] tabular-nums">
          {cups} / {goal}
        </span>
        <span className="text-xs text-[var(--ink-muted)] mb-2">glasses today</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Remove one glass"
            onClick={() => onChange(Math.max(0, cups - 1))}
            className="w-9 h-9 rounded-full border border-[var(--line-strong)] flex items-center justify-center text-[var(--ink)] hover:bg-[var(--primary-soft)] transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Add one glass"
            onClick={() => onChange(Math.min(30, cups + 1))}
            className="w-9 h-9 rounded-full bg-[var(--primary)] text-white flex items-center justify-center hover:bg-[var(--primary-hover)] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function FocusTimer() {
  const [modeMins, setModeMins] = useState<10 | 25>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const switchMode = (mins: 10 | 25) => {
    setRunning(false);
    setModeMins(mins);
    setSecondsLeft(mins * 60);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(modeMins * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const total = modeMins * 60;
  const pct = ((total - secondsLeft) / total) * 100;

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-soft)] mb-3">
        <button
          type="button"
          onClick={() => switchMode(25)}
          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            modeMins === 25
              ? 'bg-white text-[var(--primary)] shadow-xs'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          25 min
        </button>
        <button
          type="button"
          onClick={() => switchMode(10)}
          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            modeMins === 10
              ? 'bg-white text-[var(--primary)] shadow-xs'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          10-min fallback
        </button>
      </div>

      <ProgressRing percent={pct} size={88} stroke={6} label={`${mins}:${secs}`} />

      <div className="flex items-center gap-2 mt-3">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          aria-label="Reset focus timer"
          onClick={reset}
          className="p-2 rounded-full border border-[var(--line)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ModalSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[var(--surface)] rounded-t-3xl sm:rounded-3xl border border-[var(--line)] shadow-xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[var(--line-strong)] rounded-full mx-auto mt-3 sm:hidden" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
          <h3 className="font-editorial italic text-2xl text-[var(--ink)]">{title}</h3>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

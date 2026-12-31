import { useState } from 'react';
import { CoverKey } from '../types';
import { COVER_FALLBACK_BG, COVER_IMAGES } from '../lib/constants';

interface FolderCardProps {
  coverKey: CoverKey;
  title: string;
  meta: string;
  onClick?: () => void;
  compact?: boolean;
  progress?: number;
}

export function FolderCard({
  coverKey,
  title,
  meta,
  onClick,
  compact = false,
  progress,
}: FolderCardProps) {
  const [imgError, setImgError] = useState(false);
  const src = COVER_IMAGES[coverKey];
  const fallbackBg = COVER_FALLBACK_BG[coverKey];
  const isDarkCover = coverKey === 'burgundy';

  return (
    <button
      type="button"
      onClick={onClick}
      className="folder-card text-left w-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-2xl cursor-pointer"
    >
      {/* Raised folder tab */}
      <div
        className="folder-tab"
        style={{ background: fallbackBg }}
      >
        {!imgError && (
          <img
            src={src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-top scale-110"
          />
        )}
      </div>

      {/* Main folder body */}
      <div
        className={`folder-body relative border border-[var(--line)] shadow-xs group-hover:shadow-md transition-shadow ${
          compact ? 'h-24' : 'h-32 sm:h-36'
        }`}
        style={{ background: fallbackBg }}
      >
        {!imgError && (
          <img
            src={src}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: isDarkCover
              ? 'linear-gradient(to top, rgba(35, 10, 18, 0.72), rgba(35, 10, 18, 0.08))'
              : 'linear-gradient(to top, rgba(255, 250, 248, 0.9), rgba(255, 250, 248, 0.14))',
          }}
        />

        {/* Inside label plaque matching video aesthetic */}
        <div className="relative z-10 h-full flex flex-col justify-end p-3.5">
          {typeof progress === 'number' && (
            <div className="mb-2 h-1 w-full rounded-full bg-black/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, progress))}%`,
                  backgroundColor: isDarkCover ? '#f3dde4' : 'var(--primary)',
                }}
              />
            </div>
          )}
          <div
            className={`inline-flex flex-col self-start max-w-full rounded-xl px-3 py-1.5 backdrop-blur-sm ${
              isDarkCover
                ? 'bg-[rgba(44,12,22,0.58)] text-white'
                : 'bg-white/88 text-[var(--ink)]'
            }`}
          >
            <span className="font-semibold text-sm leading-tight truncate">{title}</span>
            <span
              className={`text-xs leading-tight mt-0.5 tabular-nums truncate ${
                isDarkCover ? 'text-white/80' : 'text-[var(--ink-muted)]'
              }`}
            >
              {meta}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

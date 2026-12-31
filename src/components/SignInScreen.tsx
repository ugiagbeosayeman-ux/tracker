import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { FolderCard } from './FolderCard';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

export function SignInScreen({ onSignIn, error }: SignInScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen paper-grid flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-8">
        <span className="font-editorial italic text-xl font-semibold text-[var(--primary)] whitespace-nowrap shrink-0">
          Vanessa’s 2027
        </span>
        <button
          type="button"
          onClick={handleClick}
          disabled={loading}
          className="px-5 py-2.5 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {loading ? 'Opening...' : 'Continue with Google'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-16 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium tracking-wide text-[var(--primary-muted)]">
            2027 personal planner · Mobile friendly
          </p>
          <h1
            className="font-editorial italic text-[var(--ink)] leading-[1.08]"
            style={{ fontSize: 'clamp(2.5rem, 5vw, 4.1rem)', textWrap: 'balance' }}
          >
            Welcome home, Vanessa.
          </h1>
          <p className="text-base text-[var(--ink-muted)] leading-relaxed max-w-lg">
            Your personal 2027 planner — creating a life you love, one calm week at a time.
            Start with a gentle one-question-at-a-time interview that turns your answers into
            quarterly goals, a realistic first four weeks, daily rollover tasks, personal
            expenses, academics, and a Sunday Weekly Wrap.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={handleClick}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] transition-colors shadow-sm cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {loading ? 'Connecting account...' : 'Start my 2027 interview'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
              {error}
            </p>
          )}

          <div className="pt-6 border-t border-[var(--line)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[var(--ink-muted)]">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              <span>Realistic time-fit check before building</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              <span>10-min busy-day fallbacks & rollover</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              <span>Money, courses & Weekly Wrap notes</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4 sm:gap-5">
          <FolderCard
            coverKey="hearts"
            title="My 2027 Goals"
            meta="Q1 – Q4 milestones"
            onClick={handleClick}
            progress={45}
          />
          <FolderCard
            coverKey="burgundy"
            title="First Four Weeks"
            meta="Fits your schedule"
            onClick={handleClick}
            progress={25}
          />
          <FolderCard
            coverKey="leopard"
            title="Money Overview"
            meta="Expenses & savings"
            onClick={handleClick}
          />
          <FolderCard
            coverKey="zebra"
            title="My Studies"
            meta="Courses & exams"
            onClick={handleClick}
          />
          <FolderCard
            coverKey="polka"
            title="This Week"
            meta="10-min fallback ready"
            onClick={handleClick}
          />
          <FolderCard
            coverKey="floral"
            title="Weekly Wrap"
            meta="Wins & kind notes"
            onClick={handleClick}
          />
        </div>
      </main>
    </div>
  );
}

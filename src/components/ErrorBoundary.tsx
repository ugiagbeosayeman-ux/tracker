import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application error:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'We hit a small hiccup opening your planner.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Your session needs a quick refresh. Please reload and sign in again.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Daily usage limit reached. It resets automatically at midnight Pacific.';
      }

      return (
        <div className="min-h-screen paper-grid flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[var(--surface)] rounded-3xl p-8 border border-[var(--line)] shadow-sm text-center">
            <h1 className="font-editorial italic text-3xl text-[var(--primary)] mb-3">
              Just a moment
            </h1>
            <p className="text-sm text-[var(--ink-muted)] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer"
            >
              Reload planner
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

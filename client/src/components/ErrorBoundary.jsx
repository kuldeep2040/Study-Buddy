// Catches a crash anywhere in the screens below it and shows a friendly "Reload" screen instead
// of a blank white page (which is worst in the installed app: it has no reload button).
//
// Why a class? React can only catch render errors in a class component with
// getDerivedStateFromError / componentDidCatch — there's no hook for it yet. This is the one
// exception to the "functional components only" rule.
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true }; // next render shows the fallback below
  }

  componentDidCatch(error, info) {
    // For developers (browser console). No user data in it — just what broke and where.
    console.error('[app] crashed:', error, info?.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    // Plain elements only: the app's own components might be what crashed.
    return (
      <div className="flex min-h-dvh items-center justify-center bg-page p-6">
        <div role="alert" className="w-full max-w-sm space-y-4 rounded-3xl bg-surface p-6 text-center ring-1 ring-line">
          <p className="text-3xl" aria-hidden="true">
            😵
          </p>
          <h1 className="text-lg font-bold text-ink">Something went wrong</h1>
          <p className="text-sm text-muted">
            Sorry! The app hit an unexpected problem. Your study data is safe on the server — reloading usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className="min-h-11 w-full rounded-2xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-strong"
          >
            Reload Study Buddy
          </button>
        </div>
      </div>
    );
  }
}

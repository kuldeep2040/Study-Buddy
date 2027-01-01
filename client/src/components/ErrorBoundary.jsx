// Catches a crash anywhere in the screens below it and shows a friendly "Reload" screen instead
// of a blank white page (which is worst in the installed app: it has no reload button).
//
// Why a class? React can only catch render errors in a class component with
// getDerivedStateFromError / componentDidCatch — there's no hook for it yet. This is the one
// exception to the "functional components only" rule.
import { Component, useEffect } from 'react';
import { restoreTheme } from '../utils/theme.js';
import MessageScreen from './MessageScreen.jsx';

function CrashScreen() {
  useEffect(restoreTheme, []); // Astryx's theme cleaned up when it was removed; without this, dark mode turns light
  return (
    // The theme's colours and fonts, without its (maybe broken) component.
    <div data-astryx-theme="study-buddy">
      <MessageScreen
        isError
        title="Something went wrong 😵"
        text="Sorry! The app hit an unexpected problem. Your study data is safe on the server — reloading usually fixes it."
        action={
          <button type="button" onClick={() => window.location.assign('/')} className="plain-blue-button">
            Reload Study Buddy
          </button>
        }
      />
    </div>
  );
}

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
    return <CrashScreen />;
  }
}

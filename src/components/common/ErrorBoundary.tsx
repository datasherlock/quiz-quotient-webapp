import React from 'react';
import { Button } from '../ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-screen max-w-[460px] flex-col items-start justify-center gap-3 px-6 text-fg">
          <h1 className="font-serif text-20 font-medium">Something went wrong</h1>
          <p className="text-14 text-fg-2">
            Your saved progress in this browser is untouched. Reload the page to continue.
          </p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

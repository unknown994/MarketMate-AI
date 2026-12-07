import { Component, type PropsWithChildren } from 'react';

interface ErrorBoundaryState {
  failed: boolean;
}

export class AppErrorBoundary extends Component<
  PropsWithChildren,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="not-found-page" role="alert">
          <span className="brand-mark">!</span>
          <p className="eyebrow">Something went wrong</p>
          <h1>This page could not be loaded.</h1>
          <p>Please reload the page. Your saved workspace data has not been changed.</p>
          <button
            type="button"
            className="button button-dark"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

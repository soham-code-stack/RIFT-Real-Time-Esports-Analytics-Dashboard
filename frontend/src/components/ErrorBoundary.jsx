import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Still logged to the console for debugging, but the user sees a
    // recoverable screen instead of a blank page.
    console.error("Unhandled render error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen grid place-items-center px-4 text-center">
          <div className="glass rounded-2xl p-8 max-w-md">
            <h1 className="font-display text-2xl font-600 mb-2">Something went wrong</h1>
            <p className="text-ink-muted text-sm mb-4">
              This page hit an unexpected error. Reloading usually fixes it.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="focus-ring px-4 py-2 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

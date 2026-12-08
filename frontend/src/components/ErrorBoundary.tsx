// src/components/ErrorBoundary.tsx
import React from "react";

type State = { hasError: boolean; message?: string };

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, message: undefined };
  }

  static getDerivedStateFromError(err: unknown): State {
    return { hasError: true, message: err instanceof Error ? err.message : String(err) };
  }

  componentDidCatch(error: unknown, errorInfo: any) {
    // TODO: send to logging service if needed
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 16 }}>
          <h2>Something went wrong.</h2>
          <p style={{ color: "#b91c1c" }}>{this.state.message}</p>
          <button onClick={() => this.setState({ hasError: false, message: undefined })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

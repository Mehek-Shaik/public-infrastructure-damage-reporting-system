import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error: Error) {
    console.error("Application ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.startsWith("{") && friendly.includes('"operationType"')) {
        try {
          const parsed = JSON.parse(friendly);
          friendly = parsed.error || "Database permission error.";
        } catch {
          // keep original
        }
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#05091B] p-6">
          <div className="max-w-md w-full surface-card rounded-2xl p-6 space-y-4">
            <h1 className="font-display text-lg font-bold text-[#F8FAFC]">Something went wrong</h1>
            <p className="text-sm text-[#AAB5C8] break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg btn-brand text-xs font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import React from 'react';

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
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected runtime failure in Sector-09.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406] p-6 text-white">
          <div className="w-full max-w-md border border-red-500/50 bg-[#0b0c10] p-6">
            <p className="font-mono-tech text-xs tracking-[0.25em] text-red-500 uppercase">
              SYSTEM FAULT // TELEMETRY INTERRUPTED
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-wider uppercase">
              CONNECTION OR ENGINE ERROR
            </h2>
            <p className="mt-3 break-words font-mono-tech text-xs text-zinc-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full border border-red-500 bg-red-600/90 py-2.5 font-mono-tech text-xs font-bold tracking-[0.2em] text-white uppercase hover:bg-red-500"
            >
              REINITIALIZE LINK
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

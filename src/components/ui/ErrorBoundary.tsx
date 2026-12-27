import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F2EC] p-6">
          <div className="max-w-md w-full bg-white border border-[#DDD5C7] p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-[#0A0D10] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#55616D] mb-6 leading-relaxed">
              We hit a temporary issue loading this view. Please refresh to continue exploring Sali
              Argao Boardriding and Adventures Inc.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 bg-[#0A0D10] text-white text-sm font-medium hover:bg-[#0E5A7A] transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

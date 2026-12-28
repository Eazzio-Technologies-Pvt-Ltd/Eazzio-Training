import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('UI ErrorBoundary caught:', error?.message || error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-sm w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900 m-0">Something went wrong</h2>
            <p className="text-sm text-slate-500 m-0">An unexpected error occurred while loading this page.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-sm font-bold border-0 cursor-pointer"
              style={{ background: '#00d790', color: '#081538' }}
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

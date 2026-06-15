'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-card border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle className="h-8 w-8 text-red-500" strokeWidth={1.25} />
            <div>
              <p className="text-body font-semibold text-red-700">Something went wrong</p>
              <p className="mt-1 text-body text-red-500">
                Refresh the page or{' '}
                <button
                  type="button"
                  onClick={() => this.setState({ hasError: false })}
                  className="underline"
                >
                  try again
                </button>
              </p>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

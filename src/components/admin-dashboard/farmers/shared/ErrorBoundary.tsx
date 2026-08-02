'use client';
import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      // In production, we could render a generic fallback.
      // But for this specific react-leaflet bug, the map crashes safely without taking down the page.
      return (
        <div className="p-4 bg-rose-50 rounded-xl border border-rose-200">
          <p className="text-sm font-semibold text-rose-800">The map crashed unexpectedly.</p>
          <p className="text-xs text-rose-600 mt-1">Please refresh the page to restore it.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

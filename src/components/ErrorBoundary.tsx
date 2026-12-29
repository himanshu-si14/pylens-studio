import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/** Production safety boundary so an unexpected render error never leaves a blank screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PyLens UI boundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="scroll-page">
          <div className="page-container" style={{ maxWidth: 640 }}>
            <div className="lab-callout lab-callout-error" style={{ margin: '48px 0' }}>
              <span className="eyebrow" style={{ color: 'var(--status-error)' }}>
                Workspace Recovery
              </span>
              <h1 className="section-title" style={{ margin: '6px 0 8px' }}>
                Something interrupted this view
              </h1>
              <p className="small secondary" style={{ margin: '0 0 16px' }}>
                {this.state.message}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Reload View
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

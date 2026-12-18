import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './ui';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

/** Catches render errors and shows a friendly recovery screen instead of a blank page. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Royal Flush crashed:', error, info.componentStack);
  }

  private reset = () => {
    this.setState({ error: null });
  };

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <h1 className="text-3xl text-gold-light">The table got shuffled too hard</h1>
        <p className="max-w-sm text-ink-secondary">
          Something unexpected happened. Your bankroll is safe. Try again to get back to the felt.
        </p>
        <Button onClick={this.reset}>Return to table</Button>
      </div>
    );
  }
}

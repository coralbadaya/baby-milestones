import { Component } from 'react';
import { isChunkLoadError } from '../utils/chunkError';

const RELOAD_KEY = 'yarntrailsChunkReload';

/**
 * Catches a page that fails to load or render, instead of leaving a blank
 * screen (plan P1-5). A missing code file after a new version goes live
 * reloads once onto the new version; anything else shows a retry.
 */
class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (!isChunkLoadError(error)) return;
    try {
      if (sessionStorage.getItem(RELOAD_KEY)) return;
      sessionStorage.setItem(RELOAD_KEY, '1');
    } catch {
      return;
    }
    window.location.reload();
  }

  componentDidUpdate(prevProps) {
    // A new page gets a fresh start.
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const chunk = isChunkLoadError(error);
    return (
      <div className="route-error" role="alert">
        <h1 className="route-error__title">Couldn&apos;t load this page</h1>
        <p className="route-error__text">
          {chunk
            ? 'Yarn Trails was just updated. Reload to get the new version; nothing you saved is lost.'
            : 'Something went wrong showing this page. Try again, or go back to Today.'}
        </p>
        <div className="route-error__actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              try { sessionStorage.removeItem(RELOAD_KEY); } catch { /* private mode */ }
              window.location.reload();
            }}
          >
            {chunk ? 'Reload' : 'Try again'}
          </button>
          <a className="btn-ghost" href="/">Back to Today</a>
        </div>
      </div>
    );
  }
}

export default RouteErrorBoundary;

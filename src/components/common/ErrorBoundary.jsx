import React from 'react';
import { ServerError } from '../../pages/ServerError';
import { logClientError } from '../../utils/securityUtils';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    logClientError(error, `ErrorBoundary:${errorInfo?.componentStack?.split('\n')[1]?.trim() || 'Root'}`);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return <ServerError error={this.state.error} onReset={this.handleReset} />;
    }
    return this.props.children;
  }
}

export default ErrorBoundary;

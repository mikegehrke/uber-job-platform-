import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { logger } from '../../services/logger';
import { captureError } from '../../services/sentry';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  screen?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary — fängt Render-Fehler ab.
 *
 * Verwendung:
 * - Global im Root Layout (ohne screen prop)
 * - Screen-Level mit screen="JobDetail" etc.
 *
 * Fehler werden geloggt, nie verschluckt.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const screen = this.props.screen ?? 'Global';
    logger.error('ErrorBoundary', 'uncaught_render_error', {
      screen,
      error: error.message,
      stack: error.stack?.slice(0, 500) ?? '',
      componentStack: info.componentStack?.slice(0, 500) ?? '',
    });
    captureError(error, {
      screen,
      componentStack: info.componentStack?.slice(0, 500) ?? '',
    });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <Text style={styles.title}>Fehler aufgetreten</Text>
          <Text style={styles.message}>
            {this.state.error?.message ?? 'Ein unerwarteter Fehler ist aufgetreten.'}
          </Text>
          <Text style={styles.retry} onPress={this.handleRetry}>
            Erneut versuchen
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  retry: {
    fontSize: 16,
    fontWeight: '600',
    padding: 12,
  },
});

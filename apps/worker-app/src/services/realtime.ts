import { getSupabaseClient } from '../services/supabase';
import { logger } from '../services/logger';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

type StatusListener = (status: ConnectionStatus) => void;

/**
 * Centralized Realtime Manager.
 * Blueprint Section 5: DB-driven events, deterministic channels.
 *
 * Responsibilities:
 * - Track connection status
 * - Register/unregister channel subscriptions
 * - Provide status for Diagnostics
 * - Handle reconnection
 */
class RealtimeManager {
  private channels: Map<string, RealtimeChannel> = new Map();
  private status: ConnectionStatus = 'disconnected';
  private listeners: Set<StatusListener> = new Set();

  getStatus(): ConnectionStatus {
    return this.status;
  }

  getActiveChannels(): string[] {
    return Array.from(this.channels.keys());
  }

  onStatusChange(listener: StatusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status !== status) {
      logger.info('realtime', 'status_change', { from: this.status, to: status });
      this.status = status;
      this.listeners.forEach((fn) => fn(status));
    }
  }

  subscribe(
    channelName: string,
    config: {
      table: string;
      filter?: string;
      event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
      onPayload: (payload: unknown) => void;
    }
  ): void {
    if (this.channels.has(channelName)) {
      logger.warn('realtime', 'channel_already_subscribed', { channel: channelName });
      return;
    }

    const supabase = getSupabaseClient();
    this.setStatus('connecting');

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes' as 'system',
        {
          event: config.event ?? '*',
          schema: 'public',
          table: config.table,
          filter: config.filter,
        } as Record<string, string>,
        (payload: unknown) => {
          logger.debug('realtime', 'event_received', {
            channel: channelName,
            table: config.table,
          });
          config.onPayload(payload);
        }
      )
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          this.setStatus('connected');
          logger.info('realtime', 'channel_subscribed', { channel: channelName });
        } else if (status === 'CHANNEL_ERROR') {
          this.setStatus('reconnecting');
          logger.warn('realtime', 'channel_error', { channel: channelName });
        } else if (status === 'TIMED_OUT') {
          this.setStatus('reconnecting');
          logger.warn('realtime', 'channel_timeout', { channel: channelName });
        }
      });

    this.channels.set(channelName, channel);
  }

  unsubscribe(channelName: string): void {
    const channel = this.channels.get(channelName);
    if (channel) {
      const supabase = getSupabaseClient();
      supabase.removeChannel(channel);
      this.channels.delete(channelName);
      logger.info('realtime', 'channel_unsubscribed', { channel: channelName });
    }

    if (this.channels.size === 0) {
      this.setStatus('disconnected');
    }
  }

  unsubscribeAll(): void {
    const supabase = getSupabaseClient();
    this.channels.forEach((channel) => {
      supabase.removeChannel(channel);
    });
    this.channels.clear();
    this.setStatus('disconnected');
    logger.info('realtime', 'all_channels_unsubscribed');
  }
}

export const realtimeManager = new RealtimeManager();

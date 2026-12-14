'use client';

import { createContext, useContext } from 'react';
import type { AppSocket } from '@/lib/socket';

export interface RealtimeContextValue {
  socket: AppSocket | null;
  /** True once the handshake succeeded. Views fall back to polling when false. */
  isConnected: boolean;
}

/**
 * Held apart from the provider component so hooks and the provider can both
 * import it without a cycle. Defaults to "no socket", which every consumer
 * already treats as "keep polling".
 */
export const RealtimeContext = createContext<RealtimeContextValue>({
  socket: null,
  isConnected: false,
});

export const useRealtime = (): RealtimeContextValue => useContext(RealtimeContext);

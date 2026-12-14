'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DriverLocationBroadcaster } from '@/components/booking/DriverLocationBroadcaster';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { createSocket, type AppSocket } from '@/lib/socket';
import { tokenStorage } from '@/lib/token-storage';
import { RealtimeContext, type RealtimeContextValue } from './realtime';

/**
 * Owns the single socket for the signed-in session.
 *
 * It opens after sign-in and closes on sign-out, so a connection never outlives
 * the token that authorised it. Nothing in the app depends on it being up:
 * every live view still polls, just far less often while the socket is healthy.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState<AppSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    const token = tokenStorage.get();
    if (!token) return;

    const next = createSocket(token);
    setSocket(next);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    next.on('connect', onConnect);
    next.on('disconnect', onDisconnect);
    // A rejected handshake (expired or revoked token) needs no special handling
    // here — the next REST call returns 401 and signs the user out properly.
    next.on('connect_error', onDisconnect);

    return () => {
      next.off('connect', onConnect);
      next.off('disconnect', onDisconnect);
      next.off('connect_error', onDisconnect);
      next.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, userId]);

  const value = useMemo<RealtimeContextValue>(
    () => ({ socket, isConnected }),
    [socket, isConnected],
  );

  return (
    <RealtimeContext.Provider value={value}>
      <RealtimeBridge />
      {children}
    </RealtimeContext.Provider>
  );
}

/**
 * Inside the provider so it can read the context it depends on: keeps the query
 * cache in step with incoming events, and — for drivers — streams their
 * position while a trip is under way.
 */
function RealtimeBridge() {
  const { user } = useAuth();
  useRealtimeSync();
  return user?.role === 'DRIVER' ? <DriverLocationBroadcaster /> : null;
}

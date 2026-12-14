'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/AuthContext';
import { RealtimeProvider } from '@/context/RealtimeProvider';
import { makeQueryClient } from '@/lib/query-client';

export function Providers({ children }: { children: ReactNode }) {
  // One client per app instance — created lazily so SSR renders never share state.
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* Inside AuthProvider: the socket opens with the session and closes with it. */}
        <RealtimeProvider>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </RealtimeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

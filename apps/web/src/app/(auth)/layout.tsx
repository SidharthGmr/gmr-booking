import type { ReactNode } from 'react';

// The (auth) group has no shell chrome: each page renders its own full-screen
// shell via components/account/auth-layout.tsx, so this layout just passes through.
export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

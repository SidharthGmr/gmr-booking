'use client';

import { usePathname } from 'next/navigation';

/**
 * The fleet screens serve two addresses: /admin/fleet inside the back office, and /fleet,
 * the fleet owner's own portal. Links built inside the screens must stay in whichever
 * world the visitor is standing in, or a fleet owner pressing "New booking" would be
 * marched into the admin shell and its different sidebar.
 */
export function useFleetBase(): string {
  const pathname = usePathname() || '';
  return pathname.startsWith('/fleet') ? '/fleet' : '/admin/fleet';
}

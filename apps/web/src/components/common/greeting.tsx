'use client';

import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';

/**
 * "Good to see you, <first name>" - the name comes from the session, so a caller
 * never fetches or passes it.
 *
 * `compact` is for the sticky top bar: the full-size heading is taller than the bar's
 * fixed 56px, and it renders a <p> rather than an <h1>, because the bar appears on every
 * page and each page already has its own h1 - two would make screen readers announce the
 * greeting as the page's title.
 */
export default function Greeting({
  subtitle = "Here's what's happening on the road today.",
  compact = false,
  className,
}: {
  subtitle?: string;
  compact?: boolean;
  className?: string;
}) {
  const { data: session } = useSession();
  const firstName = (session?.user?.name ?? '').trim().split(/\s+/)[0] || 'there';

    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });


  // Semantic tokens, not ink-900/ink-500: the ink palette is fixed (dark in both themes),
  // so it would render dark-on-dark the moment the header sits on the dark background.
  if (compact) {
    return (
      <div className={cn('min-w-0 leading-tight', className)}>
        <p className="mb-0 truncate text-base font-bold tracking-tight text-foreground sm:text-lg">Good to see you, {firstName}</p>
        <p className="mb-0 truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
    );
  }

  return (
    <div className={className}>
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">Good to see you, {firstName}</h1>
      <p className="mb-0 mt-1 text-sm text-muted-foreground">{subtitle}</p>
      <small className="mt-1 text-muted-foreground">{today} · here is the fleet right now.</small>
    </div>
  );
}


// export function BookRideScreen() {
//   const { currentUser } = useGetCurrentUser();

//      // Polls while mounted: a rider waiting for a driver should not have to refresh the page.
//   const active = useActiveRide();

//   if (active.isLoading) return <LoadingState label="Loading your ride" />;

//   return (
//     <>
//         <div>
//         <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
//           {currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Welcome back'}
//         </h1>
       
//       </div>
      
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[28px]">{active.data ? 'Your current ride' : 'Where to?'}</h1>
//         <p className="mt-1 text-sm text-ink-500">
//           {active.data ? 'This page updates on its own as your ride progresses.' : 'Fares quoted up front. Verified drivers. Pay in cash.'}
//         </p>
//       </div>
//       {active.data ? <ActiveRide booking={active.data} /> : <BookingForm />}
//     </>
//   );
// }



import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import { Roles } from '@cms/types';

export default withAuth(function middleware(req) {
  const pageUrl = req.nextUrl.pathname.toLowerCase();

  if (pageUrl === '/access-denied' || pageUrl === '/access-denied/') {
    const referer = req.headers.get('referer');
    const isFromMiddleware = req.nextUrl.searchParams.get('fromMiddleware');
    if (!referer || !isFromMiddleware) {
      return NextResponse.redirect(new URL('/page-not-found', req.url));
    }
  }

  const role = (req.nextauth.token?.role || '') as string;

  // Role-based page restrictions. Exact matches only - a substring check would let any
  // future role that contains another one (SUPER_ADMIN contains ADMIN) inherit its pages.
  const accessControlMap: Record<string, Roles[]> = {
    '/admin/': [Roles.ADMIN, Roles.SUPER_ADMIN, Roles.EDITOR, Roles.FLEET_OWNER],
    // Narrower than /admin/ above, and checked as well as it because the loop below tests
    // every matching prefix. The company's own cars and its money are not an editor's
    // business, which is what the API already answers - this just stops an editor landing
    // on a page that would 403 on every call.
    '/admin/fleet': [Roles.ADMIN, Roles.SUPER_ADMIN, Roles.FLEET_OWNER],
    // The whole website-content area belongs to the super admin alone. The sidebar hides
    // the links and the API refuses the writes, but a typed URL must not render either.
    '/admin/pages': [Roles.SUPER_ADMIN],
    '/admin/posts': [Roles.SUPER_ADMIN],
    '/admin/categories': [Roles.SUPER_ADMIN],
    '/admin/menus': [Roles.SUPER_ADMIN],
    '/admin/media': [Roles.SUPER_ADMIN],
    // The rider and driver portals. A driver who opens /customer is sent to
    // /access-denied, the same as anyone else without the role - these are different jobs,
    // not ranks, so holding one does not include the other. The API checks again on every
    // call; this only decides which pages render.
    '/customer': [Roles.CUSTOMER, Roles.USER],
    '/driver': [Roles.DRIVER],
    // The fleet owner's own portal: the same screens as /admin/fleet, at an address
    // of their own, the way drivers get /driver. The /admin/fleet alias above stays
    // open to them so older links (notifications included) keep working.
    '/fleet': [Roles.FLEET_OWNER],
    // The super admin's control room - every account, with role and password in reach.
    '/super-admin': [Roles.SUPER_ADMIN],
  };

  for (const [prefix, requiredRoles] of Object.entries(accessControlMap)) {
    if (pageUrl.startsWith(prefix) && !requiredRoles.some((allowed) => allowed === role)) {
      const redirectUrl = new URL('/access-denied', req.url);
      redirectUrl.searchParams.set('fromMiddleware', 'true');
      return NextResponse.redirect(redirectUrl);
    }
  }
},
  {
    /*
     * next-auth/middleware does not read `pages` from authOptions - it has its own copy,
     * and falls back to the built-in /api/auth/signin when none is given. That built-in
     * page has no error boundary under the App Router, so turning an signed-out visitor
     * away from /admin/... rendered "missing required error components" instead of a
     * login form. Both this and authOptions.pages must name the same page.
     */
    pages: {
      signIn: '/login',
    },
    callbacks: {
      authorized: ({ token }) => {
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    '/admin/:path*',
    '/customer',
    '/customer/:path*',
    '/driver',
    '/driver/:path*',
    '/fleet',
    '/fleet/:path*',
    // In the matcher (a session is required) but in no role map: the empty-cab board
    // is the one screen every signed-in role may read.
    '/empty-cabs',
    '/empty-cabs/:path*',
    '/super-admin',
    '/super-admin/:path*',
    '/account/myprofile',
    '/access-denied',
    '/access-denied/',
  ],
};

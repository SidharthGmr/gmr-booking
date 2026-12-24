import config from '@/config';
import { UserDto } from '@cms/types';
import axios from 'axios';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';

// Server-side only (no NEXT_PUBLIC_ prefix): the client secret must never be
// bundled into browser JavaScript. Failing loudly here beats the silent
// OAuthSignin error an empty string produces at runtime.
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!googleClientId || !googleClientSecret) {
  throw new Error('Please define GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in apps/web/.env.local');
}

/** Refresh this far before the access token actually expires. Must stay larger
 *  than the client-side pre-emptive refresh window in `utils/auth.ts`. */
const REFRESH_SKEW_MS = 120_000;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      authorization: {
        params: {
          // Always show the account chooser. Without this, a browser holding one
          // signed-in Google account that has authorized this app before is bounced
          // straight back with no screen at all - one click and they are in, which
          // reads as "an account appeared without asking me". The chooser is the
          // moment the person picks, and thereby approves, the identity this site
          // is about to use. Google adds its consent screen on top only the first
          // time a given account authorizes the app; that is Google's rule, not
          // something this parameter changes.
          prompt: 'select_account',
        },
      },
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: {
          label: 'Email',
          type: 'email',
          placeholder: '',
        },
        password: { label: 'Password', type: 'password' },
      },

      async authorize(credentials) {
        const loginUrl: string = `${config.apiBaseUrl}/auth/login`;

        try {
          const response = await axios.post(
            loginUrl,
            {
              email: credentials?.email,
              password: credentials?.password,
            },
            {
              headers: {
                'content-type': 'application/json',
                clientId: config.clientId,
              },
              withCredentials: false,
            }
          );

          return response.data.data.user;

        } catch (error) {
          // Throwing (rather than returning null) is what carries a message to the client:
          // NextAuth puts `error.message` in the callback redirect, and `signIn()` reads it
          // back off the URL. Returning null collapses everything to "CredentialsSignin".
          if (axios.isAxiosError(error)) {
            // No `response` means the request never landed - the API is down or unreachable.
            // Reporting that as bad credentials sends the user off hunting for a typo.
            if (!error.response) {
              throw new Error('Cannot reach the server. Please try again in a moment.');
            }
            throw new Error(error.response.data?.message || 'Invalid email or password');
          }
          throw new Error('Something went wrong while signing in. Please try again.');
        }
      },
    }),
   
  ],
  secret: `${process.env.NEXTAUTH_SECRET}`,
  // callbacks: {
  //   async jwt({ token, user }) {
  //     if (user) {
  //       (token as any).user = user;
  //       if ((user as any).token) {
  //         (token as any).token = (user as any).token;
  //       }
  //     }
  //     return token;
  //   },

  //   async session({ session, token }) {
  //     (session as any).user = (token as any).user ?? session.user;
  //     (session as any).token = (token as any).token ?? null;
  //     return session;
  //   },

  // },

  callbacks: {
    /**
     * A Google sign-in only proves who the user is to Google — the API still has
     * to issue its own access/refresh pair, exactly as /auth/login does for
     * credentials. The exchange happens here so that by the time the jwt
     * callback runs, `user` carries the API tokens whichever provider was used.
     */
    async signIn({ user, account }) {
      if (account?.provider !== 'google') {
        return true;
      }

      // Which self-service account to provision if the email is new. The OAuth
      // round-trip to Google loses all page context, so the sign-up page leaves
      // this short-lived cookie before redirecting (see GoogleSignInButton).
      // The API accepts only the self-service roles, and a fleet account is born
      // inactive, so a forged cookie cannot escalate.
      let signupRole: string | undefined;
      let allowCreate = false;
      try {
        const { cookies } = await import('next/headers');
        const roleCookie = cookies().get('g-signup-role')?.value;
        if (roleCookie === 'driver' || roleCookie === 'customer' || roleCookie === 'fleet') signupRole = roleCookie;
        // Set by GoogleSignInButton. Only the sign-up page sends true: everywhere
        // else an unknown email is refused (GOOGLE_ACCOUNT_NOT_FOUND below) and the
        // person is sent to the sign-up page to authorize the creation themselves.
        allowCreate = cookies().get('g-allow-create')?.value === '1';
      } catch {
        // Outside a request scope (e.g. tests): fall through to the customer default.
      }

      try {
        const response = await axios.post(
          `${config.apiBaseUrl}/auth/google`,
          { idToken: account.id_token, allowCreate, ...(signupRole && { role: signupRole }) },
          { headers: { 'content-type': 'application/json', clientId: config.clientId } }
        );

        const data = response.data.data as { token: string; refreshToken: string; user: UserDto };
        // Mutating `user` is the supported hand-off: NextAuth passes this same
        // object to the jwt callback on the initial sign-in.
        Object.assign(user, data.user, { token: data.token, refreshToken: data.refreshToken });
        return true;
      } catch (error) {
        // No account for that Google address, and this flow was not allowed to make
        // one. Nothing was written. The sign-up page is where they authorize it: its
        // Google button re-runs the OAuth round-trip with allowCreate set, and Google
        // skips the consent screen the second time, so the detour costs one redirect.
        // No email or name travels in this URL, deliberately.
        if (axios.isAxiosError(error) && error.response?.data?.errorCode === 'GOOGLE_ACCOUNT_NOT_FOUND') {
          return '/sign-up?google=new';
        }
        const message =
          axios.isAxiosError(error) && error.response
            ? error.response.data?.message || 'Google sign-in failed'
            : 'Cannot reach the server. Please try again in a moment.';
        // Returning a URL (instead of false) lets the login page show the real reason.
        return `/login?error=${encodeURIComponent(message)}`;
      }
    },

    async jwt({ token, user }) {
      // 1. Initial Sign In
      if (user) {
        token = { ...token, ...user };

        const apiToken = (user as any).token as string | undefined;
        if (!apiToken) {
          // Should not happen (both providers set it), but a missing API token
          // must surface as a session error, not a crash in the auth route.
          return { ...token, error: 'MissingApiToken' };
        }

        // Decode the JWT to find out when it actually expires
        const parsedToken = JSON.parse(Buffer.from(apiToken.split('.')[1], 'base64').toString());
        token.accessTokenExpires = parsedToken.exp * 1000;
        return token;
      }

      // 2. Return previous token while it is still comfortably valid.
      //    The skew keeps a caller that pre-empts expiry (see utils/auth.ts) from
      //    getting the old token back and immediately asking again.
      if (Date.now() < (token.accessTokenExpires as number) - REFRESH_SKEW_MS) {
        return token;
      }

      // 3. Access token is expiring, exchange the refresh token for a fresh pair.
      //    This callback is the ONLY place the refresh token is spent: the API
      //    rotates it on every use and revokes the session if an old one comes back,
      //    so a second refresher would sign the user out.
      try {
        const response = await axios.post(`${config.apiBaseUrl}/auth/refresh-token`, {
          token: token.refreshToken,
        }, {
          headers: { 'clientId': config.clientId, 'content-type': 'application/json' }
        });

        const refreshedTokens = response.data.data;
        const parsedNewToken = JSON.parse(Buffer.from(refreshedTokens.newToken.split('.')[1], 'base64').toString());

        return {
          ...token,
          token: refreshedTokens.newToken,
          refreshToken: refreshedTokens.refreshToken ?? token.refreshToken,
          accessTokenExpires: parsedNewToken.exp * 1000,
          error: undefined,
        };
      } catch (error) {
        return {
          ...token,
          error: "RefreshAccessTokenError",
        };
      }
    },

    async session({ session, token }) {
      // The refresh token stays in the encrypted NextAuth cookie — it must not be
      // handed to the browser, which only ever needs the short-lived access token.
      const { refreshToken, ...clientSafeToken } = token as Record<string, unknown>;
      session.user = clientSafeToken as unknown as UserDto;
      (session as any).error = token.error as string; // Pass any refresh errors to the client
      return session;
    },
  },
  session: { strategy: 'jwt' },
  events: {
    async signOut() { },
  },
  // Enable debug messages in the console if you are having problems
  debug: config.environment !== 'production',
  pages: {
    // The real login screen. '/' sent a signed-out visitor to the public homepage, which
    // has no sign-in form on it, leaving them to find /login themselves.
    signIn: '/login',
  },
};

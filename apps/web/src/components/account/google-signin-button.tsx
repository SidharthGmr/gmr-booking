'use client';

import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useState } from 'react';

/**
 * The official multicolor "G", taken from Google's sign-in branding assets.
 * Per the guidelines it must keep its own colors — never recolored or masked —
 * and always sit on the button's neutral surface.
 */
function GoogleG({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

type GoogleSignInButtonProps = {
  /** Google's approved wordings are "Sign in with Google", "Sign up with Google" and "Continue with Google". */
  label?: string;
  /** Where NextAuth should land after a successful sign-in. */
  callbackUrl?: string;
  /**
   * Which self-service account a brand-new Google email should become. The OAuth
   * redirect loses page context, so this travels as a short-lived cookie that the
   * NextAuth signIn callback reads. Ignored entirely for emails that already have
   * an account, and the API refuses anything but these two roles.
   */
  signupRole?: 'customer' | 'driver' | 'fleet';
  /**
   * Whether this press may create an account for a Google address with no account.
   *
   * Travels as a cookie, like the role does. False everywhere someone is signing
   * in: the API refuses the unknown email instead of quietly provisioning it, and
   * the person lands on the sign-up page to authorize the creation themselves.
   * Only the sign-up page passes true, where picking rider or driver and pressing
   * a button that says "Sign up" is that authorization.
   */
  allowCreate?: boolean;
  className?: string;
};

/**
 * "Sign in with Google" CTA styled to Google's official branding guidelines
 * (light theme): white surface, #747775 hairline border, #1F1F1F medium text in
 * Roboto (with the stack Google itself falls back on), the untouched
 * multicolor G, and quiet hover/focus/active state layers.
 */
export default function GoogleSignInButton({ label = 'Sign in with Google', callbackUrl, signupRole = 'customer', allowCreate = false, className }: GoogleSignInButtonProps) {
  // The OAuth redirect takes a beat; lock the button so a double click can't
  // start two flows. A failed sign-in navigates back here, which resets it.
  const [redirecting, setRedirecting] = useState(false);

  const handleClick = () => {
    setRedirecting(true);
    // Always written (never only on the driver tab), so a stale value from an
    // abandoned driver sign-up can't leak into a later customer click.
    document.cookie = `g-signup-role=${signupRole}; path=/; max-age=300; samesite=lax`;
    document.cookie = `g-allow-create=${allowCreate ? '1' : '0'}; path=/; max-age=300; samesite=lax`;
    void signIn('google', callbackUrl ? { callbackUrl } : undefined);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={redirecting}
      aria-busy={redirecting}
      style={{ fontFamily: "Roboto, 'Helvetica Neue', Arial, sans-serif", letterSpacing: '0.25px' }}
      className={cn(
        'relative flex h-10 w-full select-none items-center justify-center gap-2.5 rounded-full border px-3 text-sm font-medium transition-colors duration-150',
        // Google light-theme spec: white fill, #747775 border, #1F1F1F label.
        'border-[#747775] bg-white text-[#1F1F1F]',
        // State layers: ~8% hover, ~12% pressed, standard focus ring.
        'hover:bg-[#303030]/[0.08] active:bg-[#303030]/[0.12]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]/60 focus-visible:ring-offset-2',
        // Disabled (while redirecting): faded label and border, as per spec.
        'disabled:cursor-default disabled:border-[#1F1F1F]/20 disabled:bg-white disabled:text-[#1F1F1F]/40',
        className
      )}
    >
      {redirecting ? <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin text-[#1F1F1F]/40" /> : <GoogleG className="h-[18px] w-[18px] shrink-0" />}
      <span className="truncate">{redirecting ? 'Redirecting to Google…' : label}</span>
    </button>
  );
}

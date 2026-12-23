'use client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { AUTH_CONTROL, AUTH_FIELD, AUTH_FIELD_INVALID, AUTH_LABEL, AuthDivider } from './auth-ui';
import GoogleSignInButton from './google-signin-button';
import { toast } from '@/components/ui/use-toast';
import { useRoleRedirect } from '@/hooks/use-role-base-redirection';
import { cn } from '@/lib/utils'; 
import LoginSchema from '@/schema/LoginSchema';
import { yupResolver } from '@hookform/resolvers/yup';
import { UserDto, LoginModel } from '@cms/types';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { getSession, signIn, useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

export default function LoginModule() {
  const { data: session, status } = useSession();
  const { redirectToRoleBasedDashboard } = useRoleRedirect();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showLoader, setShowLoader] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState(false);

  // A failed OAuth sign-in (e.g. Google email with no account here) comes back
  // as a redirect to /login?error=<message> — surface it, then clean the URL.
  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError) {
      toast({
        variant: 'destructive',
        title: 'Sign-in failed',
        description: <span>{oauthError}</span>,
      });
      router.replace(callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : '/login');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const form = useForm<LoginModel>({
    resolver: yupResolver(LoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const { handleSubmit } = form;

  /**
   * Where to go once signed in.
   *
   * The middleware appends ?callbackUrl= when it turns someone away from a page they asked
   * for, and returning them to it beats dropping them on a dashboard they then have to
   * navigate out of. Only same-site paths are honoured: an absolute URL, or a
   * protocol-relative "//somewhere.else", would turn this form into an open redirect that
   * anyone could point at their own page.
   */
  const callbackUrl = useMemo(() => {
    const raw = searchParams.get('callbackUrl');
    if (!raw) return null;
    try {
      const decoded = decodeURIComponent(raw);
      return decoded.startsWith('/') && !decoded.startsWith('//') ? decoded : null;
    } catch {
      return null;
    }
  }, [searchParams]);

  const goOnward = (roles: string[]) => {
    if (callbackUrl) {
      router.replace(callbackUrl);
      return;
    }
    redirectToRoleBasedDashboard(roles);
  };

  // Redirect to role-based dashboard if user is already logged in
  useEffect(() => {
    if (session && session?.user?.role) {
      goOnward([session.user.role]);
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      if (typeof window !== 'undefined') {
        const user: UserDto = session?.user as UserDto;
        localStorage.setItem('at', user.token || '');
        localStorage.setItem('fullName', user.name || '');
        localStorage.setItem('profilePicture', user.profileImageUrl || '');
      }
    }
  }, [status, session]);

  const submitData = async (model: LoginModel) => {
    setShowLoader(true);

    const loginStatus = await signIn('credentials', {
      email: model.email,
      password: model.password,
      redirect: false,
      callbackUrl: '/',
    });

    if (loginStatus && loginStatus.ok && !loginStatus.error) {
      toast({
        variant: 'success',
        title: 'Login successful',
        description: <span>Redirecting to your dashboard...</span>,
      });

      const checkSessionAndRedirect = async () => {
        const maxRetries = 10;
        let retries = 0;

        while (retries < maxRetries) {
          const currentSession = await getSession();
          const user = currentSession?.user as UserDto;

          if (user && user.role) {
            if (typeof window !== 'undefined') {
              localStorage.setItem('at', user.token || '');
              localStorage.setItem('fullName', user.name || '');
              localStorage.setItem('profilePicture', user.profileImageUrl || (session?.user as any)?.image || '');
            }

            goOnward([user.role]);
            return;
          }

          retries++;
          await new Promise((res) => setTimeout(res, 200));
        }

        // Fallback
        setShowLoader(false);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: <span>Failed to retrieve user session</span>,
        });
      };

      await checkSessionAndRedirect();
      return;
    }
    setShowLoader(false);

    toast({
      variant: 'destructive',
      title: 'Error',
      description: <span>{loginStatus?.error || 'Invalid username or password. Please try again.'}</span>,
    });
  };

  return (
    <>
      <Form {...form}>
        <form autoComplete="off" onSubmit={handleSubmit(submitData)} className="mt-6 space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel className={AUTH_LABEL}>Email address</FormLabel>
                <FormControl>
                  <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input type="email" placeholder="name@company.com" autoComplete="email" inputMode="email" className={AUTH_CONTROL} {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-2">
                  <FormLabel className={AUTH_LABEL}>Password</FormLabel>
                  <Link href="/recover-password" className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                    Forgot?
                  </Link>
                </div>
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'pr-1.5', fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className={AUTH_CONTROL}
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <label className="flex w-fit cursor-pointer items-center gap-2 pt-0.5 text-sm text-muted-foreground">
            <Checkbox />
            Keep me signed in
          </label>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25"
            loading={showLoader}
            disabled={showLoader}
          >
            {showLoader ? 'Signing in…' : 'Sign in'}
            {!showLoader && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>
      </Form>
      <AuthDivider label="or" />
      <GoogleSignInButton />
      {/* <AuthFootnote>Sessions are encrypted. By signing in you agree to our terms of service and privacy policy.</AuthFootnote> */}
    </>
  );
}

'use client';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from '@/components/ui/use-toast';
import { useRegisterCustomer, useRegisterDriver, useRegisterFleetOwner } from '@/hooks/service-hooks/useAccountService';
import { useRoleRedirect } from '@/hooks/use-role-base-redirection';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { RegisterDriverModel, UserDto, registerCustomerFields, registerDriverFields, registerFleetOwnerFields } from '@cms/types';
import { AUTH_CONTROL, AUTH_FIELD, AUTH_FIELD_INVALID, AUTH_FLOAT_LABEL, AuthCard, AuthDivider } from './auth-ui';
import GoogleSignInButton from './google-signin-button';
import { ArrowRight, Bus, CarTaxiFront, Eye, EyeOff, Lock, Mail, Phone, UserRound } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

type Kind = 'customer' | 'driver' | 'fleet';

const DEFAULT_VALUES: RegisterDriverModel = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

/**
 * Public sign-up, as a rider or as a driver.
 *
 * The choice picks which endpoint is called, and the endpoint decides the role. There is
 * deliberately no role in the request body and no third option: an administrator account
 * is made by another administrator, never by filling in a public form.
 *
 * One form carries both shapes; the resolver swaps with the choice, so the licence fields
 * are only ever validated when they are on screen.
 */
export default function SignUpModule() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');
  // Sent back here by a Google sign-in that found no account (see the NextAuth
  // signIn callback). Nothing has been written: this page is the authorization.
  const fromGoogle = searchParams.get('google') === 'new';
  // Fleet owner is this page's default audience; ?role= still deep-links the other two.
  // A visitor Google sent back starts on customer instead: the fleet choice offers no
  // Google button, and they arrived here mid-Google-flow.
  const [kind, setKind] = useState<Kind>(
    roleParam === 'driver' ? 'driver' : roleParam === 'customer' ? 'customer' : fromGoogle ? 'customer' : 'fleet',
  );
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);

  const { data: session, status } = useSession();
  const { redirectToRoleBasedDashboard } = useRoleRedirect();

  /*
   * Hand the session's access token to HttpService before leaving the page.
   *
   * Declared ahead of the redirect because effects fire in declaration order, and the
   * dashboard starts fetching the moment it mounts: without the token already in place
   * those first calls 401 and only recover on HttpService's own retry.
   */
  useEffect(() => {
    if (status === 'authenticated' && session?.user && typeof window !== 'undefined') {
      const user = session.user as UserDto;
      localStorage.setItem('at', user.token || '');
      localStorage.setItem('fullName', user.name || '');
      localStorage.setItem('profilePicture', user.profileImageUrl || '');
    }
  }, [status, session]);

  /*
   * Signed in already, so there is nothing here to sign up for.
   *
   * This is the tail of the Google flow: signIn('google') returns to the page it started
   * from, which is this one, and the API provisions the account and issues its tokens in
   * that same round-trip. Without this the form would sit there as though nothing had
   * happened, to someone who by then has both an account and a session.
   *
   * The credentials form below is untouched - it deliberately creates no session and shows
   * the "Account created" card instead, because that route still wants a verified email.
   */
  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role) {
      redirectToRoleBasedDashboard([session.user.role]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session]);

  const registerCustomer = useRegisterCustomer();
  const registerDriver = useRegisterDriver();
  const registerFleetOwner = useRegisterFleetOwner();
  const isSaving = registerCustomer.isPending || registerDriver.isPending || registerFleetOwner.isPending;

  const form = useForm<RegisterDriverModel>({
    resolver: zodResolver(kind === 'driver' ? registerDriverFields : kind === 'fleet' ? registerFleetOwnerFields : registerCustomerFields),
    defaultValues: DEFAULT_VALUES,
  });

  const chooseKind = (next: Kind) => {
    setKind(next);
  };

  const submit = form.handleSubmit(async (model) => {
    // The resolver has already parsed the values: trimmed, lowercased email, '' -> null dates,
    // and - on the customer schema - stripped the licence fields. Send them as they are.
    const response =
      kind === 'driver'
        ? await registerDriver.mutateAsync(model)
        : kind === 'fleet'
          ? await registerFleetOwner.mutateAsync(model)
          : await registerCustomer.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201) && response.data?.success) {
      setDone(true);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'We could not create that account', description: <span>{error}</span> });
    }
  });

  if (done) {
    return (
      <AuthCard className="text-center">
        <span aria-hidden className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CarTaxiFront className="h-6 w-6" />
        </span>
        {/* <h1 className="mt-4 text-2xl font-bold tracking-tight">Account created</h1> */}
        <p className="mt-2 text-sm text-muted-foreground">
          {kind === 'driver'
            ? 'Sign in, add your licence details from your dashboard and set up your cab. You can take rides once the office has verified your licence.'
            : kind === 'fleet'
              ? 'Verify your email now. An administrator will approve your agency account, and once that is done you can sign in and run your fleet.'
              : 'Sign in and book your first ride.'}
        </p>
        <Button asChild size="lg" className="mt-6 h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25">
          <Link href="/login">
            Go to sign in
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <>
     

      {fromGoogle && (
        <div className="mt-6 rounded-xl border border-brand-500/40 bg-brand-400/10 px-4 py-3 text-sm" role="status">
          <p className="font-semibold">No account for that Google address yet.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Nothing was created. Choose your account type, then press the Google button below to create your account.
          </p>
        </div>
      )}

      {/* The account type, as a dropdown. Three choices with a sentence each outgrew the
          card row this control began as, and a select keeps the long form to one vertical
          rhythm. The icons ride along so the open menu still scans at a glance. */}
      <div className="mt-6">
        <label htmlFor="account-type" className="text-sm font-semibold text-foreground">
          Account type
        </label>
        <Select value={kind} onValueChange={(next) => chooseKind(next as Kind)}>
          <SelectTrigger id="account-type" className="mt-2 h-11 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            <SelectItem value="customer">
              <span className="flex items-center gap-2.5">
                <UserRound className="h-4 w-4 shrink-0 text-ink-700" aria-hidden />
                <span>
                  <span className="font-semibold">I need rides</span>
                  <span className="text-muted-foreground"> - book cabs around town</span>
                </span>
              </span>
            </SelectItem>
            <SelectItem value="driver">
              <span className="flex items-center gap-2.5">
                <CarTaxiFront className="h-4 w-4 shrink-0 text-ink-700" aria-hidden />
                <span>
                  <span className="font-semibold">I want to drive</span>
                  <span className="text-muted-foreground"> - earn with your car</span>
                </span>
              </span>
            </SelectItem>
            <SelectItem value="fleet">
              <span className="flex items-center gap-2.5">
                <Bus className="h-4 w-4 shrink-0 text-ink-700" aria-hidden />
                <span>
                  <span className="font-semibold">I run a fleet</span>
                  <span className="text-muted-foreground"> - travel agency &amp; rentals</span>
                </span>
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Form {...form}>
        <form autoComplete="off" onSubmit={submit} className="mt-5 space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'relative', fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <FormLabel className={AUTH_FLOAT_LABEL}>Full name</FormLabel>
                    <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input placeholder="Your full name" autoComplete="name" className={AUTH_CONTROL} {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'relative', fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <FormLabel className={AUTH_FLOAT_LABEL}>Email address</FormLabel>
                    <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input type="email" placeholder="name@example.com" autoComplete="email" inputMode="email" className={AUTH_CONTROL} {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'relative', fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <FormLabel className={AUTH_FLOAT_LABEL}>Mobile number</FormLabel>
                    <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input placeholder="10-digit mobile number" autoComplete="tel" inputMode="tel" className={AUTH_CONTROL} {...field} />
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
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'relative pr-1.5', fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <FormLabel className={AUTH_FLOAT_LABEL}>Password</FormLabel>
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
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
                <p className="text-xs text-muted-foreground">Upper and lower case, a number and a symbol.</p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'relative', fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <FormLabel className={AUTH_FLOAT_LABEL}>Confirm password</FormLabel>
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Type it again"
                      autoComplete="new-password"
                      className={AUTH_CONTROL}
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

       
          
          {kind === 'driver' && (
            <small className="block rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
              You will add your driving licence details from your driver dashboard after signing up. The office verifies them before you can take rides.
            </small>
          )}
          {kind === 'fleet' && (
            <small className="block rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
              Your agency account is created right away, but an administrator approves it before you can sign in - the fleet screens show every car and booking.
            </small>
          )}
   <Button type="submit" size="lg" className="h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25" loading={isSaving}>
            {kind === 'driver' ? 'Apply to drive' : kind === 'fleet' ? 'Register agency' : 'Create account'}
            {!isSaving && <ArrowRight className="h-4 w-4" />}
          </Button>

        </form>
      </Form>

      <AuthDivider label="or" />
      {/* The chosen option decides which account a brand-new Google email becomes. A fleet
          sign-up through Google is created inactive like the form one, so the round-trip
          ends at "awaiting administrator approval" rather than a signed-in session. */}
      <GoogleSignInButton label="Sign up with Google" signupRole={kind} allowCreate />
      {/* <AuthDivider label="Already with us" />

      <AuthAltAction href="/login">Sign in instead</AuthAltAction>

      <AuthFootnote>Driver accounts can take bookings once the office has verified the licence.</AuthFootnote> */}
    </>
  );
}

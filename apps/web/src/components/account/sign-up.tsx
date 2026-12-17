'use client';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from '@/components/ui/use-toast';
import { useRegisterCustomer, useRegisterDriver } from '@/hooks/service-hooks/useAccountService';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { RegisterDriverModel, registerCustomerFields, registerDriverFields } from '@cms/types';
import { AUTH_CONTROL, AUTH_FIELD, AUTH_FIELD_INVALID, AUTH_LABEL, AuthAltAction, AuthCard, AuthCardHeader, AuthDivider, AuthFootnote } from './auth-ui';
import { ArrowRight, CalendarDays, CarTaxiFront, Contact, Eye, EyeOff, Lock, Mail, MapPin, Phone, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

type Kind = 'customer' | 'driver';

const DEFAULT_VALUES: RegisterDriverModel = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  licenseNumber: '',
  licenseExpiry: '',
  city: '',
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
  const [kind, setKind] = useState<Kind>(searchParams.get('role') === 'driver' ? 'driver' : 'customer');
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);

  const registerCustomer = useRegisterCustomer();
  const registerDriver = useRegisterDriver();
  const isSaving = registerCustomer.isPending || registerDriver.isPending;

  const form = useForm<RegisterDriverModel>({
    resolver: zodResolver(kind === 'driver' ? registerDriverFields : registerCustomerFields),
    defaultValues: DEFAULT_VALUES,
  });

  const chooseKind = (next: Kind) => {
    setKind(next);
    // A licence error from the driver schema must not linger once those fields leave the screen.
    if (next === 'customer') form.clearErrors(['licenseNumber', 'licenseExpiry', 'city']);
  };

  const submit = form.handleSubmit(async (model) => {
    // The resolver has already parsed the values: trimmed, lowercased email, '' -> null dates,
    // and - on the customer schema - stripped the licence fields. Send them as they are.
    const response = kind === 'driver' ? await registerDriver.mutateAsync(model) : await registerCustomer.mutateAsync(model);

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
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Account created</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {kind === 'driver'
            ? 'Sign in to set up your cab. You can take rides once the office has verified your licence.'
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
    <AuthCard>
      <AuthCardHeader
        eyebrow="Join us"
        title="Create your account"
        description="Riding with us, or driving for us? Pick one to get started."
        icon={CarTaxiFront}
      />

      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
        {(
          [
            { value: 'customer', label: 'I need rides', icon: UserRound },
            { value: 'driver', label: 'I want to drive', icon: CarTaxiFront },
          ] satisfies Array<{ value: Kind; label: string; icon: typeof UserRound }>
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={kind === option.value}
            onClick={() => chooseKind(option.value)}
            className={cn(
              'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-semibold transition-all',
              kind === option.value
                ? 'border-primary bg-primary/5 text-foreground ring-2 ring-primary/20'
                : 'border-border text-muted-foreground hover:border-muted-foreground/40'
            )}
          >
            <option.icon className="h-5 w-5" />
            {option.label}
          </button>
        ))}
      </div>

      <Form {...form}>
        <form autoComplete="off" onSubmit={submit} className="mt-5 space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel className={AUTH_LABEL}>Full name</FormLabel>
                <FormControl>
                  <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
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
                <FormLabel className={AUTH_LABEL}>Email address</FormLabel>
                <FormControl>
                  <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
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
                <FormLabel className={AUTH_LABEL}>Mobile number</FormLabel>
                <FormControl>
                  <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
                    <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input placeholder="10-digit mobile number" autoComplete="tel" inputMode="tel" className={AUTH_CONTROL} {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {kind === 'driver' && (
            <>
              <FormField
                control={form.control}
                name="licenseNumber"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className={AUTH_LABEL}>Driving licence number</FormLabel>
                    <FormControl>
                      <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
                        <Contact className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <input placeholder="As printed on your licence" className={AUTH_CONTROL} {...field} />
                      </div>
                    </FormControl>
                    <p className="text-xs text-muted-foreground">The office checks this before you can take rides.</p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="licenseExpiry"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={AUTH_LABEL}>Licence expiry</FormLabel>
                      <FormControl>
                        <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
                          <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <input
                            type="date"
                            className={AUTH_CONTROL}
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            onChange={field.onChange}
                            value={typeof field.value === 'string' ? field.value : ''}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={AUTH_LABEL}>City</FormLabel>
                      <FormControl>
                        <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
                          <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <input placeholder="Where you drive" className={AUTH_CONTROL} {...field} value={field.value ?? ''} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </>
          )}

          <FormField
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel className={AUTH_LABEL}>Password</FormLabel>
                <FormControl>
                  <div className={cn(AUTH_FIELD, 'pr-1.5', fieldState.invalid && AUTH_FIELD_INVALID)}>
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
                <FormLabel className={AUTH_LABEL}>Confirm password</FormLabel>
                <FormControl>
                  <div className={cn(AUTH_FIELD, fieldState.invalid && AUTH_FIELD_INVALID)}>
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

          <Button type="submit" size="lg" className="h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25" loading={isSaving}>
            {kind === 'driver' ? 'Apply to drive' : 'Create account'}
            {!isSaving && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>
      </Form>

      <AuthDivider label="Already with us" />

      <AuthAltAction href="/login">Sign in instead</AuthAltAction>

      <AuthFootnote>Driver accounts can take bookings once the office has verified the licence.</AuthFootnote>
    </AuthCard>
  );
}

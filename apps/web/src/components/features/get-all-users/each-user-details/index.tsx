'use client';

import ConfirmBox from '@/components/common/confirm-box';
import { Badge, BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useGetUserById, useUpdateUserActiveStatus } from '@/hooks/service-hooks/useUserList.service.hook';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { ROLE_LABELS, Roles, StatusValues, UserDto } from '@cms/types';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertTriangle,
  BadgeCheck,
  Cake,
  Camera,
  Check,
  Clock,
  Copy,
  Fingerprint,
  KeyRound,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  ShieldCheck,
  ShieldOff,
  UserCog,
  UserRound,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ReactNode, useState } from 'react';
import EditUserPhoto from '../edit-photo';
import EditUserProfile from '../edit-profile';
import { ChangeRoleDialog, SetPasswordDialog } from '../user-actions';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

type BadgeVariant = BadgeProps['variant'];

/** Same wording as the users list; every role the API can hand back has a colour. */
const roleVariant: Record<string, BadgeVariant> = {
  [Roles.SUPER_ADMIN]: 'purple',
  [Roles.ADMIN]: 'indigo',
  [Roles.EDITOR]: 'blue',
  [Roles.USER]: 'zinc',
  [Roles.CUSTOMER]: 'sky',
  [Roles.DRIVER]: 'amber',
  [Roles.FLEET_OWNER]: 'green',
};

const statusVariant: Record<string, BadgeVariant> = {
  [StatusValues.Published]: 'green',
  [StatusValues.Draft]: 'amber',
  [StatusValues.InReview]: 'blue',
  [StatusValues.Reject]: 'rose',
  [StatusValues.Trash]: 'zinc',
};

const dash = (value?: string | number | null) => (value?.toString().trim() ? value : '—');

const initials = (name?: string | null) =>
  (name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '?';

export default function EachUserDetails({ userId }: { userId: string }) {
  const { data: getUserResponse, isLoading, isError, refetch } = useGetUserById(userId);
  const user = getUserResponse?.data?.data as UserDto;

  const [showEditModal, setShowEditModal] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [copied, setCopied] = useState('');
  const [roleTarget, setRoleTarget] = useState<UserDto | null>(null);
  const [passwordTarget, setPasswordTarget] = useState<UserDto | null>(null);
  const [confirmActive, setConfirmActive] = useState(false);

  // The page shows everyone the same facts; what it lets you *do* matches the API's
  // guards - profile and activation for admins, role and password for the super admin.
  const { currentUser } = useGetCurrentUser();
  const canEdit = currentUser?.role === Roles.SUPER_ADMIN || currentUser?.role === Roles.ADMIN;
  const isSuper = currentUser?.role === Roles.SUPER_ADMIN;

  const activeMutation = useUpdateUserActiveStatus();

  const date = (value?: Date | string | null, withTime = false) =>
    value ? unitOfService.DateTimeService.convertToLocalDate(value as Date, withTime) : '—';

  const copy = (value: string, key: string) => {
    navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  const toggleActive = async () => {
    const response = await activeMutation.mutateAsync({ userId: user.usersId, isActive: !user.isActive });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: user.isActive ? 'Account deactivated' : 'Account activated' });
      refetch();
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not change the account state', description: <span>{error}</span> });
    }
    setConfirmActive(false);
  };

  if (isLoading) return <UserDetailsSkeleton />;

  if (isError || !user) {
    return (
      <Card className="py-16 text-center">
        <AlertTriangle className="mx-auto h-7 w-7 text-destructive/70" />
        <p className="mt-3 text-sm font-semibold">{isError ? 'Could not load this user' : 'No user found'}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {isError ? 'Check your connection and try again.' : 'The account may have been removed.'}
        </p>
        <Button asChild variant="outline" size="sm" className="mt-5">
          <Link href="/admin/users">Back to users</Link>
        </Button>
      </Card>
    );
  }

  // The API sends the `Status` enum ("Published", "Draft", ...) though `UserDto` types it boolean.
  const status = String(user.status ?? '');
  const place = [user.city, user.state, user.country].filter(Boolean).join(', ');
  const lastSeen = user.lastLoginAt ? formatDistanceToNow(new Date(user.lastLoginAt), { addSuffix: true }) : 'never signed in';

  return (
    <div className="space-y-4">
      {/* ------------------------------------------------ hero */}
      <Card className="overflow-hidden !p-0">
        <div className="relative h-24 bg-gradient-to-br from-primary/25 via-primary/10 to-transparent sm:h-28">
          <div className="absolute inset-0 [background-image:linear-gradient(to_right,hsl(var(--border)/0.6)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.6)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="absolute -left-10 -top-16 h-48 w-48 rounded-full bg-primary/20 blur-3xl" />
        </div>

        <div className="px-4 pb-4 sm:px-6 sm:pb-5">
          <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <HeroAvatar user={user} canEdit={canEdit} onEdit={() => setShowPhotoModal(true)} />

              <div className="min-w-0 pb-1">
                <h1 className="truncate text-xl font-bold capitalize tracking-tight sm:text-2xl">{dash(user.name)}</h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge variant={roleVariant[user.role] ?? 'zinc'}>{ROLE_LABELS[user.role] ?? user.role}</Badge>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                      user.isActive
                        ? 'border-emerald-600/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-rose-600/30 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                    )}
                  >
                    <span className={cn('h-1.5 w-1.5 rounded-full', user.isActive ? 'animate-pulse bg-emerald-500' : 'bg-rose-500')} />
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                  {user.userName && <span className="text-xs text-muted-foreground">@{user.userName}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user.email && (
                <Button asChild type="button" variant="outline" size="sm" className="h-9 gap-1.5">
                  <a href={`mailto:${user.email}`}>
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </a>
                </Button>
              )}
              {user.phone && (
                <Button asChild type="button" variant="outline" size="sm" className="h-9 gap-1.5">
                  <a href={`tel:${user.phone}`}>
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                </Button>
              )}
              {canEdit && (
                <>
                  <Button type="button" size="sm" className="h-9 gap-1.5" onClick={() => setShowEditModal(true)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit profile
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="More actions">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuLabel>Manage account</DropdownMenuLabel>
                      <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => setShowPhotoModal(true)}>
                        <Camera className="h-4 w-4 text-muted-foreground" />
                        Change photo
                      </DropdownMenuItem>
                      {isSuper && (
                        <>
                          <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => setRoleTarget(user)}>
                            <UserCog className="h-4 w-4 text-muted-foreground" />
                            Change role
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => setPasswordTarget(user)}>
                            <KeyRound className="h-4 w-4 text-muted-foreground" />
                            Set password
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className={cn('cursor-pointer gap-2', user.isActive && 'text-destructive focus:text-destructive')}
                        onSelect={() => setConfirmActive(true)}
                      >
                        {user.isActive ? <ShieldOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                        {user.isActive ? 'Deactivate account' : 'Activate account'}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-[11px] text-muted-foreground">
            <CopyChip label="User ID" value={user.usersId} copied={copied === 'id'} onCopy={() => copy(user.usersId, 'id')} />
            {place && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {place}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Member since {date(user.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Fingerprint className="h-3.5 w-3.5" />
              Last seen {lastSeen}
            </span>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------ glance tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={user.isActive ? <ShieldCheck className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
          label="Account"
          value={user.isActive ? 'Active' : 'Inactive'}
          tone={user.isActive ? 'green' : 'rose'}
        />
        <StatTile
          icon={<Mail className="h-4 w-4" />}
          label="Email"
          value={user.isEmailVerified ? 'Verified' : 'Pending'}
          tone={user.isEmailVerified ? 'green' : 'amber'}
        />
        <StatTile
          icon={<Phone className="h-4 w-4" />}
          label="Phone"
          value={user.isPhoneVerified ? 'Verified' : 'Pending'}
          tone={user.isPhoneVerified ? 'green' : 'amber'}
        />
        <StatTile
          icon={<KeyRound className="h-4 w-4" />}
          label="Failed sign-ins"
          value={user.loginAttempts ?? 0}
          tone={user.loginAttempts ? 'rose' : 'green'}
        />
      </div>

      {/* ------------------------------------------------ body */}
      <Tabs defaultValue="overview">
        <TabsList className="h-9">
          <TabsTrigger value="overview" className="text-xs">
            Overview
          </TabsTrigger>
          <TabsTrigger value="security" className="text-xs">
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <Panel title="Account" icon={UserRound}>
                <dl className="grid gap-x-6 sm:grid-cols-2">
                  <Field label="Full name" value={dash(user.name)} />
                  <Field label="Username" value={user.userName ? `@${user.userName}` : '—'} />
                  <Field label="Role" value={<Badge variant={roleVariant[user.role] ?? 'zinc'}>{ROLE_LABELS[user.role] ?? user.role}</Badge>} />
                  <Field label="Record status" value={status ? <Badge variant={statusVariant[status] ?? 'zinc'}>{status}</Badge> : '—'} />
                </dl>
              </Panel>

              <Panel title="Address" icon={MapPin}>
                <dl className="grid gap-x-6 sm:grid-cols-2">
                  <Field label="Street address" value={dash(user.address)} className="sm:col-span-2" />
                  <Field label="City" value={dash(user.city)} />
                  <Field label="State" value={dash(user.state)} />
                  <Field label="Country" value={dash(user.country)} />
                  <Field label="Pincode" value={dash(user.pincode)} />
                </dl>
              </Panel>

              <Panel title="Personal" icon={Cake}>
                <dl className="grid gap-x-6">
                  <Field label="Date of birth" value={date(user.dateOfBirth)} />
                  <Field label="Bio" value={dash(user.bio)} />
                </dl>
              </Panel>
            </div>

            <div className="space-y-4">
              <Panel title="Contact" icon={Mail}>
                <div className="space-y-2">
                  <ContactRow
                    icon={Mail}
                    label="Email"
                    value={user.email}
                    href={user.email ? `mailto:${user.email}` : undefined}
                    verified={user.isEmailVerified}
                    copied={copied === 'email'}
                    onCopy={user.email ? () => copy(user.email, 'email') : undefined}
                  />
                  <ContactRow
                    icon={Phone}
                    label="Phone"
                    value={user.phone}
                    href={user.phone ? `tel:${user.phone}` : undefined}
                    verified={user.isPhoneVerified}
                    copied={copied === 'phone'}
                    onCopy={user.phone ? () => copy(user.phone as string, 'phone') : undefined}
                  />
                </div>
              </Panel>

              <Panel title="Dates" icon={Clock}>
                <dl className="grid gap-x-6">
                  <Field label="Created" value={date(user.createdAt, true)} />
                  <Field label="Last updated" value={date(user.updatedAt, true)} />
                </dl>
              </Panel>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="security" className="mt-3 space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Sign-in activity" icon={Fingerprint}>
              <dl className="grid gap-x-6">
                <Field label="Last login" value={date(user.lastLoginAt, true)} />
                <Field label="Last login IP" value={<span className="font-mono text-xs">{dash(user.lastLoginIP)}</span>} />
                <Field
                  label="Failed attempts"
                  value={
                    <span className={cn('font-semibold tabular-nums', user.loginAttempts ? 'text-amber-600 dark:text-amber-400' : '')}>
                      {user.loginAttempts ?? 0}
                    </span>
                  }
                />
              </dl>
            </Panel>

            <Panel title="Verification" icon={BadgeCheck}>
              <dl className="grid gap-x-6">
                <Field label="Email verified" value={<Flag value={user.isEmailVerified} />} />
                <Field label="Phone verified" value={<Flag value={user.isPhoneVerified} />} />
                <Field label="Account state" value={<Flag value={user.isActive} yes="Active" no="Inactive" />} />
              </dl>
            </Panel>
          </div>

          {canEdit && (
            <Card className="!p-0 overflow-hidden border-dashed">
              <div className="border-b bg-muted/40 px-4 py-2.5 sm:px-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Manage access</p>
              </div>
              <div className="divide-y">
                {isSuper && (
                  <>
                    <ActionRow
                      icon={UserCog}
                      title="Change role"
                      description="Move the account to another role; history stays attached."
                      action={
                        <Button type="button" variant="outline" size="sm" onClick={() => setRoleTarget(user)}>
                          Change role
                        </Button>
                      }
                    />
                    <ActionRow
                      icon={KeyRound}
                      title="Set a new password"
                      description="The old password stops working and every session is signed out. The current password cannot be shown - only its hash exists."
                      action={
                        <Button type="button" variant="outline" size="sm" onClick={() => setPasswordTarget(user)}>
                          Set password
                        </Button>
                      }
                    />
                  </>
                )}
                <ActionRow
                  icon={user.isActive ? ShieldOff : ShieldCheck}
                  title={user.isActive ? 'Deactivate account' : 'Activate account'}
                  description={
                    user.isActive
                      ? 'They cannot sign in until the account is activated again.'
                      : 'The account can sign in again as soon as it is activated.'
                  }
                  action={
                    <Button type="button" variant={user.isActive ? 'destructive' : 'default'} size="sm" onClick={() => setConfirmActive(true)}>
                      {user.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  }
                />
              </div>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* ------------------------------------------------ dialogs */}
      <ChangeRoleDialog user={roleTarget} onClose={() => setRoleTarget(null)} />
      <SetPasswordDialog user={passwordTarget} onClose={() => setPasswordTarget(null)} />

      {confirmActive && (
        <ConfirmBox
          isOpen={confirmActive}
          onClose={() => setConfirmActive(false)}
          onSubmit={toggleActive}
          heading={user.isActive ? 'Deactivate account' : 'Activate account'}
          loading={activeMutation.isPending}
          bodyText={
            user.isActive
              ? `${user.name} will not be able to sign in until the account is activated again.`
              : `${user.name} will be able to sign in immediately.`
          }
        />
      )}

      {showPhotoModal && (
        <EditUserPhoto
          isOpen={showPhotoModal}
          userId={userId}
          currentImageUrl={user.profileImageUrl}
          userName={user.name}
          onClose={(refresh) => {
            setShowPhotoModal(false);
            if (refresh) refetch();
          }}
        />
      )}

      {showEditModal && (
        <EditUserProfile
          isOpen={showEditModal}
          userId={userId}
          onClose={(refresh) => {
            setShowEditModal(false);
            if (refresh) refetch();
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- pieces */

function HeroAvatar({ user, canEdit, onEdit }: { user: UserDto; canEdit: boolean; onEdit: () => void }) {
  // The photo has its own dialog, and the avatar is the way into it.
  const Wrapper = canEdit ? 'button' : 'span';

  return (
    <Wrapper
      {...(canEdit ? { type: 'button' as const, onClick: onEdit, 'aria-label': 'Change profile photo' } : {})}
      className={cn(
        'group relative block h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted ring-4 ring-background sm:h-24 sm:w-24',
        canEdit && 'cursor-pointer'
      )}
    >
      {user.profileImageUrl ? (
        <Image src={user.profileImageUrl} alt={user.name || 'User profile picture'} fill sizes="96px" className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-primary/10 text-2xl font-bold text-primary">{initials(user.name)}</span>
      )}

      {canEdit && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          <Camera className="h-5 w-5 text-white" />
        </span>
      )}
    </Wrapper>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: typeof Mail; children: ReactNode }) {
  return (
    <Card className="!p-0 overflow-hidden">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5 sm:px-5">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      </div>
      <div className="px-4 py-3 sm:px-5">{children}</div>
    </Card>
  );
}

function Field({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4 border-b border-dashed border-border/60 py-2 last:border-0 sm:[&:nth-last-child(2)]:border-0',
        className
      )}
    >
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right text-sm font-medium">{value}</dd>
    </div>
  );
}

function Flag({ value, yes = 'Yes', no = 'No' }: { value?: boolean; yes?: string; no?: string }) {
  return <Badge variant={value ? 'green' : 'zinc'}>{value ? yes : no}</Badge>;
}

function ActionRow({ icon: Icon, title, description, action }: { icon: typeof Mail; title: string; description: string; action: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="shrink-0 sm:pl-4">{action}</div>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
  verified,
  copied,
  onCopy,
}: {
  icon: typeof Mail;
  label: string;
  value?: string | null;
  href?: string;
  verified?: boolean;
  copied?: boolean;
  onCopy?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-muted/30 px-3 py-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-sm">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
          {label}
          {verified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
        </p>
        {value ? (
          href ? (
            <a href={href} className="block truncate text-sm font-medium hover:text-primary hover:underline">
              {value}
            </a>
          ) : (
            <p className="truncate text-sm font-medium">{value}</p>
          )
        ) : (
          <p className="text-sm text-muted-foreground">—</p>
        )}
      </div>
      {value && onCopy && (
        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy ${label.toLowerCase()}`}
          title={copied ? 'Copied!' : `Copy ${label.toLowerCase()}`}
          className="shrink-0 rounded p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

function CopyChip({ label, value, copied, onCopy }: { label: string; value: string; copied: boolean; onCopy: () => void }) {
  return (
    <button
      type="button"
      onClick={onCopy}
      title={copied ? 'Copied!' : `Copy ${label.toLowerCase()}`}
      className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-2 py-0.5 font-mono text-[10px] transition-colors hover:bg-muted"
    >
      {label}: {value.slice(0, 8)}…{copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

function StatTile({ icon, label, value, tone }: { icon: ReactNode; label: string; value: ReactNode; tone: 'green' | 'amber' | 'rose' }) {
  const tones: Record<string, string> = {
    green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  };

  return (
    <Card className="flex items-center gap-3 !p-3.5">
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tones[tone])}>{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-bold tabular-nums">{value}</p>
      </div>
    </Card>
  );
}

function UserDetailsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading user">
      <Card className="!p-0 overflow-hidden">
        <Skeleton className="h-24 w-full rounded-none sm:h-28" />
        <div className="px-4 pb-4 sm:px-6 sm:pb-5">
          <div className="-mt-12 flex items-end gap-4 sm:-mt-14">
            <Skeleton className="h-20 w-20 rounded-2xl ring-4 ring-background sm:h-24 sm:w-24" />
            <div className="space-y-2 pb-1">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
          <Skeleton className="mt-4 h-4 w-2/3" />
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

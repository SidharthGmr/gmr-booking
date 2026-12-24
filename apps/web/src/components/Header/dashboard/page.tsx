'use client';

import Greeting from '@/components/common/greeting';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SettingsMenu } from '@/components/Header/settings-menu';
import { QuickCreate } from '@/components/Header/quick-create';
import { NotificationBell } from '@/components/Header/notification-bell';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import Link from 'next/link';
import useLogout from '@/hooks/use-logout';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { useGetUserById } from '@/hooks/service-hooks/useUserList.service.hook';
import { Roles, type UserDto } from '@cms/types';

export default function HeaderDashboard() {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border/60 bg-transparent px-4 backdrop-blur-md sm:gap-3 sm:px-6">
      <SidebarTrigger className="-ml-1.5 h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" />
      <Separator orientation="vertical" className="hidden h-5 sm:block" />
      {/* Below sm the greeting has about 60px to live in and truncates to a single
          letter - "G..." reads as a bug, not a welcome. On phones the bar keeps only
          the controls and the greeting waits for a screen it fits on. */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Greeting compact className="hidden min-w-0 sm:block" />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <QuickCreate />
        {/* One glass toolbar, not four loose buttons: the icons and the account share a
            single frosted pill, echoing the floating sidebar, with a hairline between
            the utilities and the identity. */}
        <div className="flex items-center gap-0.5 rounded-full border border-border/60 bg-background/70 p-1 shadow-sm backdrop-blur">
          <NotificationBell />
          <SettingsMenu />
          <Separator orientation="vertical" className="mx-1 h-5" />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

const profileHrefFor = (role: string): string => {
  if (role === Roles.DRIVER) return '/driver/profile';
  if (role === Roles.CUSTOMER || role === Roles.USER) return '/customer/profile';
  return '/admin/profile';
};

function AccountMenu() {
  const { currentUser } = useGetCurrentUser();
  const logout = useLogout();

  const userId = (currentUser?.userId || currentUser?.usersId || '') as string;
  const { data: userResponse, isLoading } = useGetUserById(userId, !!userId);
  const userData = userResponse?.data?.data as UserDto | undefined;

  if (!currentUser) return null;

  const name = userData?.name || currentUser.name || '';
  const email = userData?.email || currentUser.email || '';
  const role = (userData?.role || currentUser.role || '') as string;
  const profileImageUrl = userData?.profileImageUrl || '';
  // Two letters, and uppercased by the class: an empty name would otherwise leave a blank disc.
  const initials = name.trim().slice(0, 2) || '?';

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 rounded-full px-1 pr-1 hover:bg-muted md:pr-3" aria-label="Account menu">
          <Avatar className="h-7 w-7 ring-1 ring-border">
            {profileImageUrl && <AvatarImage src={profileImageUrl} className="object-cover" alt={name} />}
            <AvatarFallback className="bg-primary text-[11px] font-semibold uppercase text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[120px] truncate text-left text-sm font-medium md:block">{name.split(' ')[0]}</span>
          <ChevronDown aria-hidden className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground md:block" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} collisionPadding={8} className="w-64 rounded-lg">
        <DropdownMenuLabel className="p-1 font-normal">
          {isLoading && !name ? (
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-36" />
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-md bg-muted/50 p-2">
              <Avatar className="h-9 w-9 ring-1 ring-border">
                {profileImageUrl && <AvatarImage src={profileImageUrl} className="object-cover" alt={name} />}
                <AvatarFallback className="bg-primary text-xs font-semibold uppercase text-primary-foreground">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="mb-0 truncate text-sm font-semibold">{name}</p>
                {email && <p className="mb-0 truncate text-xs text-muted-foreground">{email}</p>}
                {role && (
                  <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {role.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>
          )}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={profileHrefFor(role)}>
            <UserRound className="h-4 w-4" />
            My profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => void logout()}>
          <LogOut className="h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

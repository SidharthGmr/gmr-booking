'use client';

import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SettingsMenu } from '@/components/Header/settings-menu';
import { GlobalSearch } from '@/components/Header/global-search';
import { QuickCreate } from '@/components/Header/quick-create';
import { NotificationBell } from '@/components/Header/notification-bell';
import { BreadCrumb } from '@/components/Header/breadcrumb';

/**
 * The bar across the top of every admin screen: sidebar toggle, breadcrumb trail, then the
 * actions. It is sticky so the trail and the search stay reachable on a long listing.
 */
export default function HeaderDashboard() {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border/70 bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-1 h-4" />

      <div className="min-w-0 flex-1">
        <BreadCrumb />
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <GlobalSearch />
        <QuickCreate />
        <NotificationBell />
        <SettingsMenu />
      </div>
    </header>
  );
}

'use client';

import Logo from '@/components/common/Logo';
import { dashboardPathFor } from '@/hooks/use-role-base-redirection';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { SideBarMenu, SideBarMenuDto } from '@/data/sidebarMenu';
import { ChevronRight, PanelLeftClose } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavUser } from './nav-user';
import CheckUserStatus from '@/components/account/check-user-status';
import useLogout from '@/hooks/use-logout';

function roleList(role: unknown): string[] {
  if (!role) return [];
  return Array.isArray(role) ? role.filter(Boolean).map(String) : [String(role)];
}

/** Trailing slashes differ between the menu data and the router, so compare without them. */
const normalize = (url: string) => (url.length > 1 ? url.replace(/\/+$/, '') : url);

function isActiveUrl(pathname: string, url: string): boolean {
  if (!url) return false;
  const target = normalize(url);
  const current = normalize(pathname);
  // `/admin` must not light up for `/admin/pages`, but `/admin/pages` should for `/admin/pages/3`.
  return target === '/admin' ? current === target : current === target || current.startsWith(`${target}/`);
}

export function AppSidebar() {
  const pathname = usePathname() || '';
  const { currentUser } = useGetCurrentUser();
  const logout = useLogout();

  const roles = roleList(currentUser?.role);
  const visible = SideBarMenu.filter((item) => item.role.some((allowed) => roles.includes(allowed)));

  // Build the groups in the order they first appear, so the data file controls the order.
  const groups = visible.reduce<{ label: string; items: SideBarMenuDto[] }[]>((acc, item) => {
    const label = item.group ?? '';
    const existing = acc.find((group) => group.label === label);
    if (existing) existing.items.push(item);
    else acc.push({ label, items: [item] });
    return acc;
  }, []);

  const { toggleSidebar } = useSidebar();

  return (
    <Sidebar variant="floating" collapsible="icon">
      <SidebarHeader className="relative">
        {/* A visible way out, inside the panel itself: the header trigger and the rail
            also toggle, but neither is discoverable from in here. Hidden when collapsed
            to rail width - there is nothing to close then. */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Close sidebar"
          title="Close sidebar"
          className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Home">
              <Link href={dashboardPathFor(roles)}>
                <Logo logoType="icon" tone="light" width={28} className="h-7 w-7 shrink-0" />
                <span className="truncate font-semibold group-data-[collapsible=icon]:hidden">Gaddi<span className="text-brand-500">wala</span></span>
           
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label || 'general'}>
            {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const subItems = (item.submenu ?? []).filter((sub) => sub.role.some((allowed) => roles.includes(allowed)));

                  if (subItems.length === 0) {
                    const active = isActiveUrl(pathname, item.url);
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                          <Link href={item.url}>
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }

                  // A parent opens when one of its children is the current page, so a deep link
                  // lands with its section already expanded.
                  const childActive = subItems.some((sub) => isActiveUrl(pathname, sub.url));
                  return (
                    <Collapsible key={item.id} asChild defaultOpen={childActive} className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton isActive={childActive} tooltip={item.title}>
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.title}</span>
                            <ChevronRight className="ml-auto h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {subItems.map((sub) => (
                              <SidebarMenuSubItem key={sub.id}>
                                <SidebarMenuSubButton asChild isActive={isActiveUrl(pathname, sub.url)}>
                                  <Link href={sub.url}>
                                    <span className="truncate">{sub.title}</span>
                                  </Link>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <NavUser />
      </SidebarFooter>
      <CheckUserStatus logout={logout} />
      <SidebarRail />
    </Sidebar>
  );
}

export default AppSidebar;

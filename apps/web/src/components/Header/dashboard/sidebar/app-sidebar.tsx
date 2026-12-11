'use client';

import Logo from '@/components/common/Logo';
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
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import useGetCurrentUser from '@/hooks/useGetCurrentUser';
import { SideBarMenu, SideBarMenuDto } from '@/data/sidebarMenu';
import { cn } from '@/lib/utils';
import { ChevronRight, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Avatar } from '@/components/taxi/ui';
import { signOut, useSession } from 'next-auth/react';

/**
 * Admin navigation.
 *
 * The menu is data, not markup: `SideBarMenu` is filtered by the signed-in user's role and
 * then grouped by its `group` field, so adding a screen means adding one entry there rather
 * than editing this file. Items without a group fall into a trailing unlabelled section.
 */

/** A user's role may arrive as a single value or a list; both are normalised to a list here. */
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
  const { data: session } = useSession();

  const name = session?.user?.name ?? 'Signed in';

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

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Home">
              <Link href="/admin">
                <Logo logoType="icon" width={28} className="h-7 w-7 shrink-0" />
                <span className="truncate font-semibold group-data-[collapsible=icon]:hidden">Admin</span>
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
                            <item.icon className={cn('h-4 w-4 shrink-0', active && 'text-primary')} />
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
      <SidebarFooter>
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold ">{name}</p>
            {currentUser?.email ? <p className="truncate text-xs text-ink-400">{currentUser.email}</p> : null}
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export default AppSidebar;

'use client';
import ConfirmBox from '@/components/common/confirm-box';
import ListPageHeader from '@/components/common/list-page-header';
import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useDeleteMenu, useGetAllMenus } from '@/hooks/service-hooks/useMenuService';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { MENU_LOCATION_LABELS, MenuListItemDto, MenuLocationEnum } from '@cms/types';
import { Link2, ListTree, PanelsTopLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

/**
 * Menus are few and long-lived, so this lists them grouped by where they appear rather than
 * as a paginated table - an author wants to see "what is in my header" at a glance.
 */

const LOCATIONS = [MenuLocationEnum.Header, MenuLocationEnum.Footer] as const;

export default function Menus() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();

  const listQuery = useGetAllMenus({ showAllRecords: true });
  const deleteMutation = useDeleteMenu();
  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteId } = useModalShowHide();

  const menus: MenuListItemDto[] = listQuery.data?.data?.data?.data ?? [];

  const handleDelete = async (id: number) => {
    const response = await deleteMutation.mutateAsync(id);
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Menu deleted' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
    closeDeleteModal(true);
  };

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={ListTree}
        title="Menus"
        description={listQuery.isPending ? 'Header and footer navigation' : `${menus.length} ${menus.length === 1 ? 'menu' : 'menus'} across the site`}
        actions={
          <Button type="button" className="h-9 gap-1.5" onClick={() => router.push('/admin/menus/0')}>
            <Plus className="h-4 w-4" />
            Add menu
          </Button>
        }
      />

      {listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load menus</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
        </Card>
      ) : listQuery.isPending ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {LOCATIONS.map((location) => {
            const group = menus.filter((menu) => menu.location === location);
            return (
              <Card key={location} className="p-5">
                <div className="flex items-center gap-2">
                  <PanelsTopLeft className="h-4 w-4 text-muted-foreground" />
                  <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">{MENU_LOCATION_LABELS[location]}</h2>
                </div>

                {group.length === 0 ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    No menu here yet. The site falls back to its built-in links until you add one.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2">
                    {group.map((menu) => (
                      <li key={menu.id} className="flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:border-primary/40">
                        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Link2 className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => router.push(`/admin/menus/${menu.id}`)}
                            className="block max-w-full truncate text-left text-sm font-semibold hover:underline"
                          >
                            {menu.name}
                          </button>
                          <p className="truncate text-[11px] text-muted-foreground">
                            /{menu.slug} · {menu.itemCount} {menu.itemCount === 1 ? 'link' : 'links'}
                          </p>
                        </div>

                        <StatusBadge status={menu.status} />

                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={() => router.push(`/admin/menus/${menu.id}`)}
                            aria-label={`Edit ${menu.name}`}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => openDeleteModal(menu.id)}
                            aria-label={`Delete ${menu.name}`}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {showDeleteModal && deleteId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={() => handleDelete(+deleteId)}
          heading="Delete menu"
          loading={deleteMutation.isPending}
          bodyText="Delete this menu and every link in it? The site falls back to its built-in links for this location."
        />
      )}
    </div>
  );
}

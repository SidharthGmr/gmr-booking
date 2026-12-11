'use client';
import ConfirmBox from '@/components/common/confirm-box';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import {
  useAddMenuItem,
  useCreateMenu,
  useDeleteMenuItem,
  useGetMenuById,
  useReorderMenuItems,
  useUpdateMenu,
  useUpdateMenuItem,
} from '@/hooks/service-hooks/useMenuService';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import {
  CreateMenuItemModel,
  MENU_LOCATION_LABELS,
  MenuItemDto,
  MenuLocation,
  MenuLocationEnum,
  ReorderMenuItemModel,
  StatusEnum,
  Status,
} from '@cms/types';
import { ArrowLeft, ChevronDown, ChevronUp, CornerDownRight, ExternalLink, Loader2, ListTree, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import MenuItemForm from './item-form';

/**
 * Menu editor: the menu's own settings, then its links as a two-level tree.
 *
 * Ordering is done with up/down buttons rather than drag-and-drop - it is keyboard accessible
 * for free and needs no extra dependency. Each move sends the whole affected level through the
 * reorder endpoint, which writes it in one transaction.
 */

interface MenuEditorProps {
  /** 0 renders the create form; any other id edits that menu. */
  id: number;
}

type DialogState =
  | { mode: 'closed' }
  | { mode: 'add'; parentId: number | null; parentLabel?: string }
  | { mode: 'edit'; item: MenuItemDto };

export default function MenuEditor({ id }: MenuEditorProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();
  const isEdit = id > 0;

  const menuQuery = useGetMenuById(id, isEdit);
  const createMenu = useCreateMenu();
  const updateMenu = useUpdateMenu();
  const addItem = useAddMenuItem();
  const updateItem = useUpdateMenuItem();
  const deleteItem = useDeleteMenuItem();
  const reorder = useReorderMenuItems();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [location, setLocation] = useState<MenuLocation>(MenuLocationEnum.Header);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<Status>(StatusEnum.Published);
  const [dialog, setDialog] = useState<DialogState>({ mode: 'closed' });

  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteItemId } = useModalShowHide();

  const menu = menuQuery.data?.data?.data;
  useEffect(() => {
    if (!menu) return;
    setName(menu.name);
    setSlug(menu.slug);
    setLocation(menu.location);
    setDescription(menu.description ?? '');
    setStatus(menu.status);
  }, [menu]);

  const items = menu?.items ?? [];
  const savingMenu = createMenu.isPending || updateMenu.isPending;
  const savingItem = addItem.isPending || updateItem.isPending;

  const saveMenu = async () => {
    if (!name.trim()) {
      toast({ variant: 'destructive', title: 'Enter a menu name' });
      return;
    }

    const model = {
      name: name.trim(),
      slug: slug.trim() || null,
      location,
      description: description.trim() || null,
      status,
    };

    const response = isEdit ? await updateMenu.mutateAsync({ id, model }) : await createMenu.mutateAsync(model);
    if (response && (response.status === 200 || response.status === 201) && response.data.data) {
      const saved = response.data.data;
      toast({ variant: 'success', title: `"${saved.name}" ${isEdit ? 'saved' : 'created'}` });
      setSlug(saved.slug);
      if (!isEdit) router.replace(`/admin/menus/${saved.id}`);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save the menu', description: <span>{error}</span> });
    }
  };

  const submitItem = async (model: CreateMenuItemModel) => {
    const response =
      dialog.mode === 'edit'
        ? await updateItem.mutateAsync({ itemId: dialog.item.id, menuId: id, model })
        : await addItem.mutateAsync({ menuId: id, model });

    if (response && (response.status === 200 || response.status === 201)) {
      toast({ variant: 'success', title: dialog.mode === 'edit' ? 'Link saved' : 'Link added' });
      setDialog({ mode: 'closed' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save the link', description: <span>{error}</span> });
    }
  };

  const removeItem = async (itemId: number) => {
    const response = await deleteItem.mutateAsync({ itemId, menuId: id });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Link deleted' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
    closeDeleteModal(true);
  };

  /** Swaps an item with its neighbour and renumbers the level so the order is unambiguous. */
  const move = async (siblings: MenuItemDto[], index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;

    const reordered = [...siblings];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved as MenuItemDto);

    const payload: ReorderMenuItemModel[] = reordered.map((item, position) => ({
      id: item.id,
      parentId: item.parentId,
      displayOrder: position,
    }));

    const response = await reorder.mutateAsync({ menuId: id, model: { items: payload } });
    if (!response || response.status !== 200) {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not reorder', description: <span>{error}</span> });
    }
  };

  const renderRow = (item: MenuItemDto, siblings: MenuItemDto[], index: number, depth: number) => (
    <li key={item.id}>
      <div className={cn('flex items-center gap-2 rounded-xl border border-border/70 p-3', depth > 0 && 'ml-6 border-dashed')}>
        {depth > 0 ? <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" aria-hidden /> : null}

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
            {item.label}
            {item.status !== StatusEnum.Published ? (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">Hidden</span>
            ) : null}
            {item.target === '_blank' ? <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-label="Opens in a new tab" /> : null}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {item.href}
            {item.cmsPageSlug ? ' · page link' : ''}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            disabled={index === 0 || reorder.isPending}
            onClick={() => move(siblings, index, -1)}
            aria-label={`Move ${item.label} up`}
            title="Move up"
          >
            <ChevronUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            disabled={index === siblings.length - 1 || reorder.isPending}
            onClick={() => move(siblings, index, 1)}
            aria-label={`Move ${item.label} down`}
            title="Move down"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>

          {depth === 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => setDialog({ mode: 'add', parentId: item.id, parentLabel: item.label })}
              aria-label={`Add a link under ${item.label}`}
              title="Add submenu link"
            >
              <Plus className="h-4 w-4" />
            </Button>
          ) : null}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={() => setDialog({ mode: 'edit', item })}
            aria-label={`Edit ${item.label}`}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={() => openDeleteModal(item.id)}
            aria-label={`Delete ${item.label}`}
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {item.children.length > 0 ? (
        <ul className="mt-2 space-y-2">{item.children.map((child, childIndex) => renderRow(child, item.children, childIndex, depth + 1))}</ul>
      ) : null}
    </li>
  );

  if (isEdit && menuQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0">
            <Link href="/admin/menus" aria-label="Back to menus">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 truncate text-lg font-bold">
              <ListTree className="h-4 w-4 shrink-0 text-muted-foreground" />
              {isEdit ? name || 'Edit menu' : 'New menu'}
            </h1>
            <p className="truncate text-xs text-muted-foreground">{MENU_LOCATION_LABELS[location]}</p>
          </div>
        </div>

        <Button type="button" onClick={saveMenu} disabled={savingMenu}>
          {savingMenu ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {isEdit ? 'Save menu' : 'Create menu'}
        </Button>
      </div>

      <Card className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="menu-name">Name</Label>
            <Input id="menu-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Main navigation" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="menu-slug">
              Slug <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input id="menu-slug" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="auto from the name" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Select value={location} onValueChange={(next) => setLocation(next as MenuLocation)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(MENU_LOCATION_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(next) => setStatus(next as Status)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(StatusEnum).map((value) => (
                  <SelectItem key={value} value={value}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="menu-description">
            Description <span className="font-normal text-muted-foreground">(internal note)</span>
          </Label>
          <Textarea id="menu-description" rows={2} value={description} onChange={(event) => setDescription(event.target.value)} />
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">Links</h2>
            <p className="text-xs text-muted-foreground">
              {isEdit ? 'Use + on a link to nest one under it. Menus support one level of submenu.' : 'Create the menu first, then add its links.'}
            </p>
          </div>
          <Button type="button" variant="outline" className="h-9 gap-1.5" disabled={!isEdit} onClick={() => setDialog({ mode: 'add', parentId: null })}>
            <Plus className="h-4 w-4" />
            Add link
          </Button>
        </div>

        {!isEdit ? null : items.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No links yet - use &ldquo;Add link&rdquo; to build this menu.
          </p>
        ) : (
          <ul className="mt-5 space-y-2">{items.map((item, index) => renderRow(item, items, index, 0))}</ul>
        )}
      </Card>

      <MenuItemForm
        open={dialog.mode !== 'closed'}
        onClose={() => setDialog({ mode: 'closed' })}
        onSubmit={submitItem}
        saving={savingItem}
        item={dialog.mode === 'edit' ? dialog.item : undefined}
        parentId={dialog.mode === 'add' ? dialog.parentId : null}
        parentLabel={dialog.mode === 'add' ? dialog.parentLabel : undefined}
      />

      {showDeleteModal && deleteItemId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={() => removeItem(+deleteItemId)}
          heading="Delete link"
          loading={deleteItem.isPending}
          bodyText="Delete this link? Any submenu links nested under it are deleted too."
        />
      )}
    </div>
  );
}

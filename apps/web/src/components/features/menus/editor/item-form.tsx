'use client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useGetAllCmsPages } from '@/hooks/service-hooks/useCmsPageService';
import { CreateMenuItemModel, MenuItemDto, StatusEnum } from '@cms/types';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * Add/edit dialog for one menu link.
 *
 * A link is either a CMS page (picked from the list, so it keeps working after a slug rename)
 * or a free-text URL. The two are mutually exclusive on the API, so the form offers them as a
 * mode switch rather than two fields that can disagree.
 */

type LinkMode = 'page' | 'url';

interface MenuItemFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (model: CreateMenuItemModel) => Promise<void> | void;
  saving: boolean;
  /** Present when editing; absent when adding. */
  item?: MenuItemDto | undefined;
  /** Set when adding a submenu link under a specific parent. */
  parentId?: number | null;
  parentLabel?: string | undefined;
}

export default function MenuItemForm({ open, onClose, onSubmit, saving, item, parentId = null, parentLabel }: MenuItemFormProps) {
  const [label, setLabel] = useState('');
  const [mode, setMode] = useState<LinkMode>('url');
  const [url, setUrl] = useState('');
  const [cmsPageId, setCmsPageId] = useState<string>('');
  const [newTab, setNewTab] = useState(false);
  const [published, setPublished] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pagesQuery = useGetAllCmsPages({ showAllRecords: true }, open);
  const pages = pagesQuery.data?.data?.data?.data ?? [];

  // Re-seed whenever the dialog opens so a previous edit never leaks into the next one.
  useEffect(() => {
    if (!open) return;
    setLabel(item?.label ?? '');
    setMode(item?.cmsPageId != null ? 'page' : 'url');
    setUrl(item?.url ?? '');
    setCmsPageId(item?.cmsPageId != null ? String(item.cmsPageId) : '');
    setNewTab(item?.target === '_blank');
    setPublished((item?.status ?? StatusEnum.Published) === StatusEnum.Published);
    setError(null);
  }, [open, item]);

  const submit = async () => {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setError('Enter a label for this link');
      return;
    }
    if (mode === 'url' && !url.trim()) {
      setError('Enter a URL, or switch to linking a page');
      return;
    }
    if (mode === 'page' && !cmsPageId) {
      setError('Pick the page this link points at');
      return;
    }

    setError(null);
    await onSubmit({
      label: trimmedLabel,
      ...(mode === 'page' ? { cmsPageId: Number(cmsPageId), url: null } : { url: url.trim(), cmsPageId: null }),
      ...(item ? {} : { parentId }),
      target: newTab ? '_blank' : '_self',
      status: published ? StatusEnum.Published : StatusEnum.Draft,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {item ? 'Edit link' : parentId ? `Add link under “${parentLabel ?? 'item'}”` : 'Add link'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="menu-item-label">Label</Label>
            <Input id="menu-item-label" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="About us" />
          </div>

          <div className="space-y-1.5">
            <Label>Links to</Label>
            <Select value={mode} onValueChange={(next) => setMode(next as LinkMode)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="url">A URL or path</SelectItem>
                <SelectItem value="page">A page on this site</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {mode === 'url' ? (
            <div className="space-y-1.5">
              <Label htmlFor="menu-item-url">URL</Label>
              <Input id="menu-item-url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="/blog or https://example.com" />
              <p className="text-[11px] text-muted-foreground">A path (/blog), an anchor (#footer), or a full URL.</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Page</Label>
              <Select value={cmsPageId} onValueChange={setCmsPageId} disabled={pagesQuery.isPending}>
                <SelectTrigger>
                  <SelectValue placeholder={pagesQuery.isPending ? 'Loading pages…' : 'Choose a page'} />
                </SelectTrigger>
                <SelectContent>
                  {pages.map((page) => (
                    <SelectItem key={page.id} value={String(page.id)}>
                      {page.name} (/{page.slug})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">The URL is resolved at render time, so renaming the page keeps this link working.</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label className="text-sm">Open in a new tab</Label>
            </div>
            <Switch checked={newTab} onCheckedChange={setNewTab} />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0">
              <Label className="text-sm">Visible on the site</Label>
              <p className="text-xs text-muted-foreground">Turn off to keep the link without showing it to visitors.</p>
            </div>
            <Switch checked={published} onCheckedChange={setPublished} />
          </div>

          {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {item ? 'Save link' : 'Add link'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

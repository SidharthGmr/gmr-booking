'use client';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import config from '@/config';
import { CreateCmsPageModel } from '@cms/types';
import { Link2, Pencil, RotateCcw, TriangleAlert } from 'lucide-react';
import { UseFormReturn } from 'react-hook-form';

/** `https://example.com/` -> `example.com`, so the prefix reads like an address bar. */
const siteHost = () => {
  const raw = config.appUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  return raw.replace(/^https?:\/\//, '').replace(/\/+$/, '') || 'your-site';
};

interface UrlFieldProps {
  form: UseFormReturn<CreateCmsPageModel>;
  /** The slug the page will actually get, already resolved for auto mode. */
  slugPreview: string;
  /** Slug as currently saved - null on a page that has never been saved. */
  savedSlug: string | null;
  isPublished: boolean;
}

/**
 * One control for the page address.
 *
 * The stored model has two fields (`urlOption` + `slug`); presenting both made authors pick
 * a mode from a dropdown and then type into a box that might be disabled. Here the URL is
 * simply shown, generated from the page name, and "Customise" turns it into an editable box.
 */
export default function UrlField({ form, slugPreview, savedSlug, isPublished }: UrlFieldProps) {
  const urlOption = form.watch('urlOption') ?? 'default';
  const isCustom = urlOption === 'custom';
  const host = siteHost();

  const customise = () => {
    // Seed the box with the current address so the author edits it rather than starting blank
    // - an empty custom slug is a validation error.
    form.setValue('urlOption', 'custom', { shouldDirty: true });
    form.setValue('slug', slugPreview === '…' ? '' : slugPreview, { shouldDirty: true, shouldValidate: true });
  };

  const useAutomatic = () => {
    form.setValue('urlOption', 'default', { shouldDirty: true });
    form.setValue('slug', '', { shouldDirty: true });
    form.clearErrors('slug');
  };

  // In automatic mode the API regenerates the slug from the name on every save, so renaming a
  // live page silently moves it. That is the one outcome worth stopping an author for.
  const urlWillMove = !isCustom && isPublished && savedSlug !== null && slugPreview !== '…' && slugPreview !== savedSlug;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">Page address</span>
        {isCustom ? (
          <Button type="button" variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs text-muted-foreground" onClick={useAutomatic}>
            <RotateCcw className="h-3 w-3" />
            Use automatic address
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={customise}>
            <Pencil className="h-3 w-3" />
            Customise
          </Button>
        )}
      </div>

      {isCustom ? (
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <div className="flex items-center overflow-hidden rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
                  <span className="shrink-0 select-none border-r bg-muted/50 px-3 py-2 text-sm text-muted-foreground">{host}/</span>
                  <Input
                    {...field}
                    value={field.value ?? ''}
                    placeholder="our-story"
                    className="h-auto rounded-none border-0 py-2 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    autoFocus
                  />
                </div>
              </FormControl>
              <p className="text-xs text-muted-foreground">Lowercase letters, numbers and hyphens only.</p>
              <FormMessage />
            </FormItem>
          )}
        />
      ) : (
        <div className="flex items-center gap-2 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-sm">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">
            <span className="text-muted-foreground">{host}/</span>
            <span className={slugPreview === '…' ? 'text-muted-foreground' : 'font-medium text-foreground'}>
              {slugPreview === '…' ? 'type a page name above' : slugPreview}
            </span>
          </span>
        </div>
      )}

      {urlWillMove ? (
        <div className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            This page is live. Saving will move it from <strong>/{savedSlug}</strong> to <strong>/{slugPreview}</strong>, and links to the old address will stop working.
            Choose <em>Customise</em> to keep the current address.
          </p>
        </div>
      ) : !isCustom ? (
        <p className="text-xs text-muted-foreground">Generated from the page name.</p>
      ) : null}
    </div>
  );
}

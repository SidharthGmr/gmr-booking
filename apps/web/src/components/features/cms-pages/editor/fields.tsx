'use client';
import CodeEditor, { CodeLanguage } from '@/components/common/code-editor';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CreateCmsPageModel } from '@cms/types';
import { ReactNode } from 'react';
import { UseFormReturn } from 'react-hook-form';

type PageForm = UseFormReturn<CreateCmsPageModel>;

type BooleanField = 'includeHeader' | 'includeFooter' | 'passwordEnabled' | 'conditionEnabled' | 'hideFromSearch' | 'disableRecaptcha' | 'excludeFromSitemap';

interface SwitchRowProps {
  form: PageForm;
  name: BooleanField;
  label: string;
  hint?: ReactNode;
  /**
   * Show the switch as ON when the stored value is false. Several stored flags are negatives
   * (`hideFromSearch`, `excludeFromSitemap`); a toggle labelled "Hide…" that you turn off to
   * show something is a double negative, so the UI asks the positive question instead.
   */
  inverted?: boolean;
  disabled?: boolean;
}

/** A labelled switch laid out as a full-width row: text on the left, control on the right. */
export function SwitchRow({ form, name, label, hint, inverted, disabled }: SwitchRowProps) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => {
        const checked = inverted ? !field.value : !!field.value;
        return (
          <FormItem className={cn('flex items-start justify-between gap-4 space-y-0', disabled && 'opacity-60')}>
            <div className="min-w-0">
              <FormLabel className="cursor-pointer text-sm font-medium leading-snug">{label}</FormLabel>
              {hint ? <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
            </div>
            <FormControl>
              <Switch
                checked={checked}
                disabled={disabled}
                onCheckedChange={(next) => field.onChange(inverted ? !next : next)}
                className="mt-0.5 shrink-0"
              />
            </FormControl>
          </FormItem>
        );
      }}
    />
  );
}

type CodeField = 'cssContent' | 'jsContent' | 'headerScript' | 'afterBodyScript' | 'footerScript' | 'preloadScript';

/** The tracking/third-party slots hold full tags (<script>, <link>, <noscript>), hence HTML. */
const CODE_LANGUAGE: Record<CodeField, CodeLanguage> = {
  cssContent: 'css',
  jsContent: 'javascript',
  headerScript: 'html',
  afterBodyScript: 'html',
  footerScript: 'html',
  preloadScript: 'html',
};

interface CodeFieldProps {
  form: PageForm;
  name: CodeField;
  label: string;
  /** Where the code ends up on the page, in plain words. */
  placement: string;
  height?: number;
  placeholder?: string;
}

export function CodeField({ form, name, label, placement, height = 160, placeholder }: CodeFieldProps) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <FormLabel className="text-sm font-medium">{label}</FormLabel>
            <span className="text-[11px] text-muted-foreground">{placement}</span>
          </div>
          <FormControl>
            <CodeEditor
              value={field.value ?? ''}
              onChange={field.onChange}
              language={CODE_LANGUAGE[name]}
              height={height}
              placeholder={placeholder}
              aria-label={label}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

type CountedName = 'metaTitle' | 'metaDescription' | 'ogTitle' | 'ogDescription';

interface CountedFieldProps {
  form: PageForm;
  name: CountedName;
  label: string;
  /** Soft guidance only - the counter turns amber past it, nothing blocks saving. */
  recommended: number;
  textarea?: boolean;
  placeholder?: string;
  hint?: string;
}

export function CountedField({ form, name, label, recommended, textarea, placeholder, hint }: CountedFieldProps) {
  const length = (form.watch(name) ?? '').length;
  const over = length > recommended;
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <div className="flex items-center justify-between gap-3">
            <FormLabel className="text-sm font-medium">{label}</FormLabel>
            <span className={cn('text-[11px] tabular-nums', over ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
              {length} / {recommended}
            </span>
          </div>
          <FormControl>
            {textarea ? (
              <Textarea value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value)} rows={3} placeholder={placeholder} />
            ) : (
              <Input {...field} value={field.value ?? ''} placeholder={placeholder} />
            )}
          </FormControl>
          {over ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">Search engines usually cut this off after about {recommended} characters.</p>
          ) : hint ? (
            <p className="text-xs text-muted-foreground">{hint}</p>
          ) : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** A titled group inside a tab, so related settings read as one unit. */
export function Section({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('space-y-4', className)}>
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

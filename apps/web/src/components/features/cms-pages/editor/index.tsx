'use client';
import CodeEditor from '@/components/common/code-editor';
import ImagePicker from '@/components/common/admin-media/image-picker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCreateCmsPage, useGetCmsPageById, useUpdateCmsPage } from '@/hooks/service-hooks/useCmsPageService';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CmsPageDto, cmsPageFields, CreateCmsPageModel, PageStatus, PageStatusEnum } from '@cms/types';
import {
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Info,
  Loader2,
  Lock,
  MoreHorizontal,
  PenLine,
  Search,
  ShieldCheck,
  TriangleAlert,
  Undo2,
  Upload,
  WifiOff,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FieldErrors, useForm } from 'react-hook-form';
import { CodeField, CountedField, Section, SwitchRow } from './fields';
import HtmlImportDialog, { ImportedHtml } from './html-import-dialog';
import { SearchPreview, SocialPreview, StatusPanel } from './panels';
import PreviewDialog from './preview-dialog';
import SchemaMarkupEditor, { parseSchemaEntry, SchemaEntry } from './schema-markup-editor';
import UrlField from './url-field';

// CKEditor touches window at import time, so it only ever loads in the browser.
const CustomEditor = dynamic(() => import('@/components/wyswygeditor'), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
});

const DEFAULT_VALUES: CreateCmsPageModel = {
  name: '',
  slug: '',
  urlOption: 'default',
  status: PageStatusEnum.Draft,
  includeHeader: true,
  includeFooter: true,
  thumbnailUrl: '',
  passwordEnabled: false,
  password: '',
  conditionEnabled: false,
  conditionForm: null,
  htmlContent: '',
  cssContent: '',
  jsContent: '',
  metaTitle: '',
  metaDescription: '',
  metaKeywords: '',
  canonicalUrl: '',
  robots: '',
  ogTitle: '',
  ogDescription: '',
  ogImageUrl: '',
  headerScript: '',
  afterBodyScript: '',
  footerScript: '',
  preloadScript: '',
  hideFromSearch: false,
  disableRecaptcha: false,
  excludeFromSitemap: false,
  sitemapPriority: 0.5,
};

type TabId = 'content' | 'seo' | 'access' | 'developer';
type CodeTab = 'html' | 'css' | 'js';

/**
 * Which section each field lives in, so a validation error can open it. Fields shown in the
 * always-visible sidebar (layout, thumbnail) are deliberately absent - there is nothing to open.
 */
const FIELD_TABS: Partial<Record<keyof CreateCmsPageModel, TabId>> = {
  name: 'content',
  slug: 'content',
  urlOption: 'content',
  htmlContent: 'content',
  cssContent: 'content',
  jsContent: 'content',
  metaTitle: 'seo',
  metaDescription: 'seo',
  metaKeywords: 'seo',
  canonicalUrl: 'seo',
  robots: 'seo',
  ogTitle: 'seo',
  ogDescription: 'seo',
  ogImageUrl: 'seo',
  hideFromSearch: 'seo',
  excludeFromSitemap: 'seo',
  sitemapPriority: 'seo',
  passwordEnabled: 'access',
  password: 'access',
  conditionEnabled: 'access',
  conditionForm: 'access',
  schemaMarkup: 'developer',
  headerScript: 'developer',
  afterBodyScript: 'developer',
  footerScript: 'developer',
  preloadScript: 'developer',
  disableRecaptcha: 'developer',
};

const ROBOTS_OPTIONS = [
  { value: 'index,follow', label: 'Index this page and follow its links (normal)' },
  { value: 'noindex,follow', label: "Don't index, but follow its links" },
  { value: 'index,nofollow', label: "Index, but don't follow its links" },
  { value: 'noindex,nofollow', label: "Don't index and don't follow links" },
];

const PRIORITY_OPTIONS = [
  { value: 1, label: 'Highest' },
  { value: 0.8, label: 'High' },
  { value: 0.5, label: 'Normal' },
  { value: 0.3, label: 'Low' },
  { value: 0.1, label: 'Lowest' },
];

type AccessMode = 'public' | 'password' | 'form';

const clientSlugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const dtoToValues = (dto: CmsPageDto): CreateCmsPageModel => ({
  name: dto.name,
  slug: dto.slug,
  urlOption: dto.urlOption,
  status: dto.status,
  includeHeader: dto.includeHeader,
  includeFooter: dto.includeFooter,
  thumbnailUrl: dto.thumbnailUrl ?? '',
  passwordEnabled: dto.passwordEnabled,
  password: '',
  conditionEnabled: dto.conditionEnabled,
  conditionForm: dto.conditionForm,
  htmlContent: dto.htmlContent,
  cssContent: dto.cssContent ?? '',
  jsContent: dto.jsContent ?? '',
  metaTitle: dto.metaTitle ?? '',
  metaDescription: dto.metaDescription ?? '',
  metaKeywords: dto.metaKeywords ?? '',
  canonicalUrl: dto.canonicalUrl ?? '',
  robots: dto.robots ?? '',
  ogTitle: dto.ogTitle ?? '',
  ogDescription: dto.ogDescription ?? '',
  ogImageUrl: dto.ogImageUrl ?? '',
  headerScript: dto.headerScript ?? '',
  afterBodyScript: dto.afterBodyScript ?? '',
  footerScript: dto.footerScript ?? '',
  preloadScript: dto.preloadScript ?? '',
  hideFromSearch: dto.hideFromSearch,
  disableRecaptcha: dto.disableRecaptcha,
  excludeFromSitemap: dto.excludeFromSitemap,
  sitemapPriority: dto.sitemapPriority,
});

interface CmsPageEditorProps {
  id: number;
}

export default function CmsPageEditor({ id }: CmsPageEditorProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();
  const isEdit = id > 0;

  const pageQuery = useGetCmsPageById(id, isEdit);
  const createMutation = useCreateCmsPage();
  const updateMutation = useUpdateCmsPage();

  // ?tab= lets the pages list deep-link straight to a section from its row menu.
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const [tab, setTab] = useState<TabId>(() =>
    requestedTab === 'seo' || requestedTab === 'access' || requestedTab === 'developer' ? requestedTab : 'content'
  );
  const [codeTab, setCodeTab] = useState<CodeTab>('html');
  // Code is the default: page bodies are hand-written HTML with utility classes, and the
  // visual editor drops markup it does not recognise when it round-trips the document.
  const [contentMode, setContentMode] = useState<'code' | 'visual'>('code');
  const [schemaEntries, setSchemaEntries] = useState<SchemaEntry[]>([]);
  const [schemaDirty, setSchemaDirty] = useState(false);
  // Remounts CKEditor whenever the content is replaced from outside (load, import).
  const [editorKey, setEditorKey] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [removePasswordFlag, setRemovePasswordFlag] = useState(false);
  const [advancedSeoOpen, setAdvancedSeoOpen] = useState(false);

  const form = useForm<CreateCmsPageModel>({
    resolver: zodResolver(cmsPageFields),
    defaultValues: DEFAULT_VALUES,
  });

  const page = pageQuery.data?.data?.data;
  useEffect(() => {
    if (!page) return;
    form.reset(dtoToValues(page));
    setSchemaEntries((page.schemaMarkup ?? []).map((value) => ({ text: JSON.stringify(value, null, 2), error: null })));
    setSchemaDirty(false);
    setRemovePasswordFlag(false);
    setEditorKey((key) => key + 1);
    // Advanced crawler settings open themselves when something in them is already set.
    setAdvancedSeoOpen(!!(page.robots || page.canonicalUrl || page.metaKeywords));
  }, [page, form]);

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isDirty = form.formState.isDirty || schemaDirty;
  useUnsavedChangesWarning(isDirty && !isSaving);

  const values = form.watch();
  // Status is only ever changed by the action buttons, so the saved value is the truth.
  const currentStatus: PageStatus = (page?.status ?? PageStatusEnum.Draft) as PageStatus;
  const isPublished = isEdit && currentStatus === PageStatusEnum.Published;

  const slugPreview =
    values.urlOption === 'custom'
      ? values.slug || '…'
      : isEdit && page && page.name === values.name
        ? page.slug
        : clientSlugify(values.name || '') || '…';

  const accessMode: AccessMode = values.passwordEnabled ? 'password' : values.conditionEnabled ? 'form' : 'public';

  // ---- section indicators: where the errors are, and which optional sections are in use
  const errors = form.formState.errors;
  const schemaInvalid = schemaEntries.some((entry) => parseSchemaEntry(entry.text).error);
  const tabHasError = (target: TabId) =>
    (Object.keys(errors) as (keyof CreateCmsPageModel)[]).some((key) => FIELD_TABS[key] === target) || (target === 'developer' && schemaInvalid);

  const developerCount =
    [values.headerScript, values.afterBodyScript, values.footerScript, values.preloadScript].filter((v) => !!v?.trim()).length +
    schemaEntries.length +
    (values.disableRecaptcha ? 1 : 0);

  const onInvalid = (fieldErrors: FieldErrors<CreateCmsPageModel>) => {
    const firstField = Object.keys(fieldErrors)[0] as keyof CreateCmsPageModel | undefined;
    const target = firstField ? FIELD_TABS[firstField] : undefined;
    if (target) setTab(target);
    if (firstField === 'htmlContent') setCodeTab('html');
    if (firstField === 'cssContent') setCodeTab('css');
    if (firstField === 'jsContent') setCodeTab('js');
    toast({ variant: 'destructive', title: 'Some fields need attention', description: <span>The section with the problem is marked with a red dot.</span> });
  };

  const saveWith = (statusOverride?: PageStatus) =>
    form.handleSubmit(async (formValues) => {
      if (schemaInvalid) {
        setTab('developer');
        toast({ variant: 'destructive', title: 'Fix the invalid structured data before saving' });
        return;
      }
      const schemaObjects = schemaEntries
        .map((entry) => parseSchemaEntry(entry.text).value)
        .filter((value): value is Record<string, unknown> => !!value);

      const model: CreateCmsPageModel = {
        ...formValues,
        status: statusOverride ?? formValues.status,
        schemaMarkup: schemaObjects.length > 0 ? schemaObjects : null,
        removePassword: removePasswordFlag,
      };
      if (!model.password) delete model.password;

      const response = isEdit ? await updateMutation.mutateAsync({ id, model }) : await createMutation.mutateAsync(model);
      if (response && (response.status === 200 || response.status === 201) && response.data.data) {
        const saved = response.data.data;
        const verb =
          saved.status === PageStatusEnum.Published
            ? currentStatus === PageStatusEnum.Published && isEdit
              ? 'updated'
              : 'published'
            : saved.status === PageStatusEnum.Unpublished
              ? 'unpublished'
              : saved.status === PageStatusEnum.Archived
                ? 'archived'
                : 'saved as a draft';
        toast({ variant: 'success', title: `"${saved.name}" ${verb}` });
        form.reset(dtoToValues(saved));
        setSchemaDirty(false);
        setRemovePasswordFlag(false);
        if (!isEdit) router.replace(`/admin/pages/${saved.id}`);
      } else {
        const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
        toast({ variant: 'destructive', title: 'Could not save the page', description: <span>{error}</span> });
      }
    }, onInvalid)();

  // Ctrl/Cmd+S saves without changing the page's status - the shortcut every editor trains.
  const saveRef = useRef(saveWith);
  saveRef.current = saveWith;
  const handleShortcut = useCallback((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      void saveRef.current();
    }
  }, []);
  useEffect(() => {
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [handleShortcut]);

  const setAccessMode = (mode: AccessMode) => {
    form.setValue('passwordEnabled', mode === 'password', { shouldDirty: true });
    form.setValue('conditionEnabled', mode === 'form', { shouldDirty: true });
    if (mode !== 'password') form.clearErrors('password');
    if (mode !== 'form') form.clearErrors('conditionForm');
    if (mode === 'form' && !form.getValues('conditionForm')) form.setValue('conditionForm', 'contact', { shouldDirty: true });
  };

  const applyImport = (imported: ImportedHtml) => {
    const setText = (field: keyof CreateCmsPageModel, value: string | null) => {
      if (value) form.setValue(field, value, { shouldDirty: true });
    };
    if (!form.getValues('name') && imported.title) setText('name', imported.title);
    setText('metaTitle', imported.title);
    setText('metaDescription', imported.metaDescription);
    setText('metaKeywords', imported.metaKeywords);
    setText('canonicalUrl', imported.canonicalUrl);
    setText('robots', imported.robots);
    setText('ogTitle', imported.ogTitle);
    setText('ogDescription', imported.ogDescription);
    setText('ogImageUrl', imported.ogImageUrl);
    setText('cssContent', imported.css);
    setText('headerScript', imported.headerScripts);
    setText('preloadScript', imported.preloadLinks);
    form.setValue('htmlContent', imported.bodyHtml, { shouldDirty: true });
    if (imported.schemaJson.length > 0) {
      setSchemaEntries(
        imported.schemaJson.map((text) => {
          const { value, error } = parseSchemaEntry(text);
          return { text: value ? JSON.stringify(value, null, 2) : text, error };
        })
      );
      setSchemaDirty(true);
    }
    setContentMode('code');
    setCodeTab('html');
    setEditorKey((key) => key + 1);
    toast({
      variant: 'success',
      title: 'HTML imported',
      description: <span>The body, styles, SEO tags and scripts were split into their own fields. Review them before publishing.</span>,
    });
  };

  const previewSchemaObjects = useMemo(
    () => schemaEntries.map((entry) => parseSchemaEntry(entry.text).value).filter((value): value is Record<string, unknown> => !!value),
    [schemaEntries]
  );

  if (isEdit && pageQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Skeleton className="h-[520px] w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (isEdit && (pageQuery.isError || (!pageQuery.isPending && !page))) {
    return (
      <Card className="py-16 text-center">
        <p className="text-sm font-semibold text-destructive">Could not load this page</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/admin/pages">Back to pages</Link>
        </Button>
      </Card>
    );
  }

  const title = values.name?.trim() || (isEdit ? page?.name : '') || 'New page';

  return (
    <Form {...form}>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
        {/* ===================================================== Action bar */}
        <div className="sticky top-14 z-20 -mx-3 border-b bg-background/95 px-3 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Button asChild type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Back to pages">
                <Link href="/admin/pages">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight">{title}</h1>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {isSaving ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Saving…
                    </>
                  ) : isDirty ? (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Unsaved changes
                    </>
                  ) : isEdit ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" /> All changes saved
                    </>
                  ) : (
                    'Not saved yet'
                  )}
                  <span className="hidden text-muted-foreground/60 sm:inline">· Ctrl+S to save</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" className="h-9 gap-1.5" onClick={() => setShowPreview(true)}>
                <Eye className="h-4 w-4" />
                Preview
              </Button>

              {isPublished ? (
                <Button type="button" className="h-9 min-w-24" disabled={isSaving} onClick={() => saveWith(PageStatusEnum.Published)}>
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update'}
                </Button>
              ) : (
                <>
                  <Button type="button" variant="outline" className="h-9" disabled={isSaving} onClick={() => saveWith(isEdit ? currentStatus : PageStatusEnum.Draft)}>
                    {!isEdit || currentStatus === PageStatusEnum.Draft ? 'Save draft' : 'Save'}
                  </Button>
                  <Button type="button" className="h-9 min-w-24" disabled={isSaving} onClick={() => saveWith(PageStatusEnum.Published)}>
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Publish'}
                  </Button>
                </>
              )}

              {isEdit ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="More actions" disabled={isSaving}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    {isPublished ? (
                      <>
                        <DropdownMenuItem asChild>
                          <a href={`/${page?.slug}`} target="_blank" rel="noopener noreferrer" className="gap-2">
                            <ExternalLink className="h-4 w-4" />
                            View live page
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2" onSelect={() => saveWith(PageStatusEnum.Unpublished)}>
                          <WifiOff className="h-4 w-4" />
                          Unpublish (take offline)
                        </DropdownMenuItem>
                      </>
                    ) : null}
                    {currentStatus !== PageStatusEnum.Archived ? (
                      <DropdownMenuItem className="gap-2" onSelect={() => saveWith(PageStatusEnum.Archived)}>
                        <Archive className="h-4 w-4" />
                        Move to archive
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem className="gap-2" onSelect={() => saveWith(PageStatusEnum.Draft)}>
                        <Undo2 className="h-4 w-4" />
                        Restore as draft
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* ===================================================== Main column */}
          <div className="min-w-0">
            <Tabs value={tab} onValueChange={(next) => setTab(next as TabId)} className="space-y-4">
              <TabsList className="grid h-auto w-full grid-cols-2 gap-1 bg-muted/60 p-1 sm:grid-cols-4">
                <SectionTab value="content" icon={FileText} label="Content" error={tabHasError('content')} />
                <SectionTab value="seo" icon={Search} label="SEO & sharing" error={tabHasError('seo')} />
                <SectionTab value="access" icon={ShieldCheck} label="Access" error={tabHasError('access')} badge={accessMode !== 'public' ? 'On' : undefined} />
                <SectionTab
                  value="developer"
                  icon={Code2}
                  label="Developer"
                  error={tabHasError('developer')}
                  badge={developerCount > 0 ? String(developerCount) : undefined}
                />
              </TabsList>

              {/* ------------------------------------------------ Content */}
              <TabsContent value="content" className="mt-0 space-y-4">
                <Card className="space-y-5">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Page name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g. Our Story" autoFocus={!isEdit} className="h-11 text-base font-medium" />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">Shown in the admin, and used as the browser tab title unless you set an SEO title.</p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <UrlField form={form} slugPreview={slugPreview} savedSlug={page?.slug ?? null} isPublished={isPublished} />
                </Card>

                <Card className="space-y-0 overflow-hidden p-0 md:p-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-3 py-2">
                    <div className="flex items-center gap-1" role="tablist" aria-label="Page code">
                      <CodeTabButton active={codeTab === 'html'} onClick={() => setCodeTab('html')} label="HTML" />
                      <CodeTabButton active={codeTab === 'css'} onClick={() => setCodeTab('css')} label="CSS" filled={!!values.cssContent?.trim()} />
                      <CodeTabButton active={codeTab === 'js'} onClick={() => setCodeTab('js')} label="JavaScript" filled={!!values.jsContent?.trim()} />
                    </div>

                    <div className="flex items-center gap-2">
                      {codeTab === 'html' ? (
                        <div className="flex items-center gap-0.5 rounded-md border bg-background p-0.5" role="group" aria-label="Editor mode">
                          <ModeButton active={contentMode === 'code'} onClick={() => setContentMode('code')} icon={Code2} label="Code" />
                          <ModeButton
                            active={contentMode === 'visual'}
                            onClick={() => {
                              setContentMode('visual');
                              setEditorKey((key) => key + 1);
                            }}
                            icon={PenLine}
                            label="Visual"
                          />
                        </div>
                      ) : null}
                      <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => setShowImport(true)}>
                        <Upload className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Import HTML file</span>
                        <span className="sm:hidden">Import</span>
                      </Button>
                    </div>
                  </div>

                  {codeTab === 'html' && contentMode === 'visual' ? (
                    <div className="flex gap-2 border-b bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
                      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <p>The visual editor is for simple text pages. It can remove custom classes, attributes and layout markup - switch back to Code if the page was built in HTML.</p>
                    </div>
                  ) : null}

                  <FormField
                    control={form.control}
                    name={codeTab === 'html' ? 'htmlContent' : codeTab === 'css' ? 'cssContent' : 'jsContent'}
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          {codeTab === 'html' && contentMode === 'visual' ? (
                            <div className="[&_.ck-editor__editable]:min-h-[440px]">
                              <CustomEditor
                                key={editorKey}
                                data={field.value ?? ''}
                                onChange={(_event: unknown, editor: { getData: () => string }) =>
                                  form.setValue('htmlContent', editor.getData(), { shouldDirty: true })
                                }
                              />
                            </div>
                          ) : (
                            <CodeEditor
                              key={codeTab}
                              value={(field.value as string | null | undefined) ?? ''}
                              onChange={field.onChange}
                              language={codeTab === 'html' ? 'html' : codeTab === 'css' ? 'css' : 'javascript'}
                              height={520}
                              className="rounded-none border-0"
                              placeholder={
                                codeTab === 'html'
                                  ? '<section>\n  <h1>Hello</h1>\n</section>'
                                  : codeTab === 'css'
                                    ? '.hero {\n  padding: 4rem 0;\n}'
                                    : "document.querySelector('.hero')"
                              }
                              aria-label={codeTab === 'html' ? 'Page HTML' : codeTab === 'css' ? 'Page CSS' : 'Page JavaScript'}
                            />
                          )}
                        </FormControl>
                        <div className="px-4 pb-2">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  <p className="border-t bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
                    {codeTab === 'html'
                      ? 'The page body, rendered between the site header and footer.'
                      : codeTab === 'css'
                        ? 'Styles for this page only - added to the page head as a <style> tag.'
                        : 'Runs on this page only - added at the end of the page body as a <script> tag.'}
                  </p>
                </Card>
              </TabsContent>

              {/* ------------------------------------------------ SEO & sharing */}
              <TabsContent value="seo" className="mt-0">
                <Card className="space-y-8">
                  <Section title="Search result" description="How this page appears on Google and other search engines.">
                    <SearchPreview title={values.metaTitle || values.name || ''} slug={slugPreview === '…' ? '' : slugPreview} description={values.metaDescription || ''} />
                    <CountedField form={form} name="metaTitle" label="SEO title" recommended={60} placeholder={values.name || 'Defaults to the page name'} hint="Leave empty to use the page name." />
                    <CountedField form={form} name="metaDescription" label="SEO description" recommended={160} textarea placeholder="One or two sentences that make someone want to click." />
                  </Section>

                  <div className="border-t" />

                  <Section title="Search engine visibility" description="Whether search engines may list this page at all.">
                    <SwitchRow
                      form={form}
                      name="hideFromSearch"
                      inverted
                      label="Show this page in search results"
                      hint="Turn off for thank-you pages, internal pages and duplicates."
                    />

                    {values.hideFromSearch ? (
                      <InfoNote icon={EyeOff}>Search engines are told not to index this page, and it is left out of the sitemap.</InfoNote>
                    ) : (
                      <div className="space-y-4 rounded-lg border p-4">
                        <SwitchRow form={form} name="excludeFromSitemap" inverted label="List in sitemap.xml" hint="The sitemap tells search engines which pages exist." />
                        {!values.excludeFromSitemap ? (
                          <FormField
                            control={form.control}
                            name="sitemapPriority"
                            render={({ field }) => {
                              const current = field.value ?? 0.5;
                              const options = PRIORITY_OPTIONS.some((option) => option.value === current)
                                ? PRIORITY_OPTIONS
                                : [...PRIORITY_OPTIONS, { value: current, label: `Custom (${current})` }];
                              return (
                                <FormItem className="flex flex-wrap items-center justify-between gap-3 space-y-0">
                                  <div className="min-w-0">
                                    <FormLabel className="text-sm font-medium">Sitemap priority</FormLabel>
                                    <p className="mt-0.5 text-xs text-muted-foreground">A hint to crawlers relative to your other pages - not a ranking boost.</p>
                                  </div>
                                  <Select value={String(current)} onValueChange={(next) => field.onChange(Number(next))}>
                                    <FormControl>
                                      <SelectTrigger className="w-40">
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {options.map((option) => (
                                        <SelectItem key={option.value} value={String(option.value)}>
                                          {option.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </FormItem>
                              );
                            }}
                          />
                        ) : null}
                      </div>
                    )}

                    <Collapsible open={advancedSeoOpen} onOpenChange={setAdvancedSeoOpen}>
                      <CollapsibleTrigger asChild>
                        <button type="button" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
                          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', advancedSeoOpen && 'rotate-180')} />
                          Advanced crawler settings
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-4 space-y-4">
                        {!values.hideFromSearch ? (
                          <FormField
                            control={form.control}
                            name="robots"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium">Robots instruction</FormLabel>
                                <Select value={field.value || 'index,follow'} onValueChange={field.onChange}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {ROBOTS_OPTIONS.map((option) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ) : null}
                        <FormField
                          control={form.control}
                          name="canonicalUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">Canonical URL</FormLabel>
                              <FormControl>
                                <Input {...field} value={field.value ?? ''} placeholder="https://example.com/original-page" />
                              </FormControl>
                              <p className="text-xs text-muted-foreground">Only if this page duplicates another - points search engines at the original.</p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="metaKeywords"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">Meta keywords</FormLabel>
                              <FormControl>
                                <Input {...field} value={field.value ?? ''} placeholder="comma, separated, keywords" />
                              </FormControl>
                              <p className="text-xs text-muted-foreground">Ignored by Google; some smaller search engines still read it.</p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </CollapsibleContent>
                    </Collapsible>
                  </Section>

                  <div className="border-t" />

                  <Section title="Social sharing" description="The card shown when this page is shared on social media or in chat apps. Empty fields fall back to the SEO title and description.">
                    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                      <div className="space-y-4">
                        <CountedField form={form} name="ogTitle" label="Share title" recommended={60} placeholder={values.metaTitle || values.name || 'Defaults to the SEO title'} />
                        <CountedField form={form} name="ogDescription" label="Share description" recommended={160} textarea placeholder={values.metaDescription || 'Defaults to the SEO description'} />
                        <FormField
                          control={form.control}
                          name="ogImageUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">Share image</FormLabel>
                              <FormControl>
                                <ImagePicker value={field.value} onChange={(url) => field.onChange(url ?? '')} label="share image" />
                              </FormControl>
                              <p className="text-xs text-muted-foreground">1200 × 630 px works on every platform.</p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <SocialPreview
                        title={values.ogTitle || values.metaTitle || values.name || ''}
                        description={values.ogDescription || values.metaDescription || ''}
                        image={values.ogImageUrl || ''}
                      />
                    </div>
                  </Section>
                </Card>
              </TabsContent>

              {/* ------------------------------------------------ Access */}
              <TabsContent value="access" className="mt-0">
                <Card className="space-y-6">
                  <Section title="Who can view this page?" description="Choose one. Admins can always see the page here in the editor.">
                    <div className="grid gap-3" role="radiogroup" aria-label="Who can view this page">
                      <AccessOption
                        selected={accessMode === 'public'}
                        onSelect={() => setAccessMode('public')}
                        icon={Globe}
                        title="Anyone"
                        description="Everyone with the link can open the page."
                      />
                      <AccessOption
                        selected={accessMode === 'password'}
                        onSelect={() => setAccessMode('password')}
                        icon={Lock}
                        title="People with the password"
                        description="Visitors see a password prompt first."
                      >
                        <FormField
                          control={form.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">{page?.hasPassword ? 'Change password' : 'Password'}</FormLabel>
                              <FormControl>
                                <div className="relative max-w-sm">
                                  <Input
                                    {...field}
                                    value={field.value ?? ''}
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    placeholder={page?.hasPassword ? 'Leave blank to keep the current password' : 'At least 4 characters'}
                                    className="pr-10"
                                  />
                                  <button
                                    type="button"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    onClick={() => setShowPassword((value) => !value)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                  >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                              </FormControl>
                              {page?.hasPassword ? <p className="text-xs text-muted-foreground">A password is already set.</p> : null}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </AccessOption>
                      <AccessOption
                        selected={accessMode === 'form'}
                        onSelect={() => setAccessMode('form')}
                        icon={ShieldCheck}
                        title="People who have submitted a form"
                        description="Good for gated downloads: visitors fill in a form, then the page opens."
                      >
                        <FormField
                          control={form.control}
                          name="conditionForm"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">Which form?</FormLabel>
                              <Select value={field.value ?? ''} onValueChange={field.onChange}>
                                <FormControl>
                                  <SelectTrigger className="max-w-sm">
                                    <SelectValue placeholder="Choose a form" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="contact">Contact form</SelectItem>
                                  <SelectItem value="subscribe">Newsletter sign-up</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </AccessOption>
                    </div>
                  </Section>

                  {currentStatus !== PageStatusEnum.Published ? (
                    <InfoNote icon={Info}>This page is not published yet, so nobody outside the admin can open it regardless of this setting.</InfoNote>
                  ) : null}

                  {page?.hasPassword && accessMode !== 'password' ? (
                    removePasswordFlag ? (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>The saved password will be deleted when you save.</span>
                        <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setRemovePasswordFlag(false)}>
                          <Undo2 className="h-3 w-3" />
                          Undo
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        A password from earlier is still stored and will come back if you switch to password protection.{' '}
                        <button type="button" className="font-medium text-destructive hover:underline" onClick={() => setRemovePasswordFlag(true)}>
                          Delete it
                        </button>
                      </p>
                    )
                  ) : null}
                </Card>
              </TabsContent>

              {/* ------------------------------------------------ Developer */}
              <TabsContent value="developer" className="mt-0">
                <Card className="space-y-8">
                  <InfoNote icon={Info}>
                    Optional. Most pages never need anything here - it is for analytics tags, structured data and other code a developer or marketing tool gives you.
                  </InfoNote>

                  <Section title="Tracking & third-party code" description="Paste full tags, exactly as the tool provides them.">
                    <CodeField form={form} name="headerScript" label="Head code" placement="inside <head>" placeholder={'<script async src="https://www.googletagmanager.com/…"></script>'} />
                    <CodeField form={form} name="afterBodyScript" label="Body start code" placement="right after <body>" placeholder="<noscript>…</noscript>" />
                    <CodeField form={form} name="footerScript" label="Body end code" placement="just before </body>" placeholder="<script>…</script>" />
                    <CodeField form={form} name="preloadScript" label="Preload hints" placement="inside <head>" height={120} placeholder={'<link rel="preload" href="/fonts/Inter.woff2" as="font" crossorigin>'} />
                  </Section>

                  <div className="border-t" />

                  <Section title="Structured data (JSON-LD)" description="Helps search engines understand the page. Each entry is one JSON object; valid entries are added to the page head.">
                    <SchemaMarkupEditor
                      entries={schemaEntries}
                      onChange={(entries) => {
                        setSchemaEntries(entries);
                        setSchemaDirty(true);
                      }}
                    />
                  </Section>

                  <div className="border-t" />

                  <Section title="Performance">
                    <SwitchRow
                      form={form}
                      name="disableRecaptcha"
                      label="Skip loading Google reCAPTCHA on this page"
                      hint="Speeds the page up when it has no forms. Leave off if the page contains a form."
                    />
                  </Section>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* ===================================================== Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
            <Card>
              <StatusPanel
                status={currentStatus}
                isNew={!isEdit}
                savedSlug={page?.slug ?? null}
                passwordEnabled={!!values.passwordEnabled}
                conditionEnabled={!!values.conditionEnabled && !values.passwordEnabled}
                hideFromSearch={!!values.hideFromSearch}
              />
            </Card>

            <Card className="space-y-4">
              <h2 className="text-sm font-semibold">Layout</h2>
              <SwitchRow form={form} name="includeHeader" label="Show site header" hint="The navigation bar at the top." />
              <SwitchRow form={form} name="includeFooter" label="Show site footer" hint="The links and contact details at the bottom." />
            </Card>

            <Card className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold">Thumbnail</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Shown next to the page in the admin list.</p>
              </div>
              <FormField
                control={form.control}
                name="thumbnailUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <ImagePicker value={field.value} onChange={(url) => field.onChange(url ?? '')} label="thumbnail" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </Card>
          </aside>
        </div>
      </form>

      {showPreview && <PreviewDialog isOpen={showPreview} onClose={() => setShowPreview(false)} values={values} schemaObjects={previewSchemaObjects} />}
      {showImport && <HtmlImportDialog isOpen={showImport} onClose={() => setShowImport(false)} onImport={applyImport} />}
    </Form>
  );
}

// ---------------------------------------------------------------- local pieces

function SectionTab({ value, icon: Icon, label, error, badge }: { value: TabId; icon: typeof FileText; label: string; error?: boolean; badge?: string }) {
  return (
    <TabsTrigger
      value={value}
      className="relative h-10 gap-2 text-sm text-foreground/70 hover:text-foreground data-[state=active]:text-foreground"
    >
      <Icon className="h-4 w-4" />
      {label}
      {badge && !error ? <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{badge}</span> : null}
      {error ? <span className="h-2 w-2 rounded-full bg-destructive" aria-label="Has errors" /> : null}
    </TabsTrigger>
  );
}

function CodeTabButton({ active, onClick, label, filled }: { active: boolean; onClick: () => void; label: string; filled?: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
        active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      {label}
      {filled ? <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-label="has code" /> : null}
    </button>
  );
}

function ModeButton({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: typeof Code2; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors',
        active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </button>
  );
}

function AccessOption({
  selected,
  onSelect,
  icon: Icon,
  title,
  description,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: typeof Globe;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('rounded-lg border transition-colors', selected ? 'border-primary bg-primary/5' : 'hover:border-foreground/20')}>
      <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="flex w-full items-start gap-3 p-4 text-left">
        <span
          className={cn(
            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2',
            selected ? 'border-primary' : 'border-muted-foreground/40'
          )}
          aria-hidden
        >
          {selected ? <span className="h-2 w-2 rounded-full bg-primary" /> : null}
        </span>
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', selected ? 'text-primary' : 'text-muted-foreground')} />
        <span className="min-w-0">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block text-xs text-muted-foreground">{description}</span>
        </span>
      </button>
      {selected && children ? <div className="border-t px-4 pb-4 pt-3 sm:pl-[3.25rem]">{children}</div> : null}
    </div>
  );
}

function InfoNote({ icon: Icon, children }: { icon: typeof Info; children: ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-lg border bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

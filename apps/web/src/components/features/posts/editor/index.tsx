'use client';
import ImagePicker from '@/components/common/admin-media/image-picker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useGetAllCategories } from '@/hooks/service-hooks/useCategoryService';
import { useCreatePost, useGetPostById, useUpdatePost } from '@/hooks/service-hooks/usePostService';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreatePostModel, PageStatus, PageStatusEnum, PostDto, postFields } from '@cms/types';
import { ArrowLeft, Loader2, Newspaper } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FieldErrors, useForm } from 'react-hook-form';

// CKEditor touches window at import time, so it only ever loads in the browser.
const CustomEditor = dynamic(() => import('@/components/wyswygeditor'), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
});

const DEFAULT_VALUES: CreatePostModel = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  featuredImage: '',
  status: PageStatusEnum.Draft,
  isFeatured: false,
  readingMinutes: null,
  tags: [],
  categoryIds: [],
  metaTitle: '',
  metaDescription: '',
  metaKeywords: '',
  canonicalUrl: '',
  robots: '',
  ogTitle: '',
  ogDescription: '',
  ogImageUrl: '',
  hideFromSearch: false,
};

/** Which tab a field lives on, so a validation error can open the tab that holds it. */
const FIELD_TABS: Record<string, string> = {
  title: 'content',
  slug: 'content',
  excerpt: 'content',
  content: 'content',
  featuredImage: 'content',
  readingMinutes: 'content',
  tags: 'organise',
  categoryIds: 'organise',
  metaTitle: 'seo',
  metaDescription: 'seo',
  metaKeywords: 'seo',
  canonicalUrl: 'seo',
  robots: 'seo',
  ogTitle: 'seo',
  ogDescription: 'seo',
  ogImageUrl: 'seo',
};

/** Mirrors slug.util.ts on the API so the preview matches what will actually be stored. */
const clientSlugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function dtoToValues(post: PostDto): CreatePostModel {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? '',
    content: post.content ?? '',
    featuredImage: post.featuredImage ?? '',
    status: post.status,
    isFeatured: post.isFeatured,
    readingMinutes: post.readingMinutes ?? null,
    tags: post.tags ?? [],
    categoryIds: (post.categories ?? []).map((category) => category.id),
    metaTitle: post.metaTitle ?? '',
    metaDescription: post.metaDescription ?? '',
    metaKeywords: post.metaKeywords ?? '',
    canonicalUrl: post.canonicalUrl ?? '',
    robots: post.robots ?? '',
    ogTitle: post.ogTitle ?? '',
    ogDescription: post.ogDescription ?? '',
    ogImageUrl: post.ogImageUrl ?? '',
    hideFromSearch: post.hideFromSearch,
  };
}

interface PostEditorProps {
  /** 0 renders the create form; any other id edits that post. */
  id: number;
}

export default function PostEditor({ id }: PostEditorProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();
  const isEdit = id > 0;

  const postQuery = useGetPostById(id, isEdit);
  const createMutation = useCreatePost();
  const updateMutation = useUpdatePost();
  const categoriesQuery = useGetAllCategories({ showAllRecords: true });

  const [tab, setTab] = useState('content');
  // Remounts CKEditor whenever the content is replaced from outside (initial load).
  const [editorKey, setEditorKey] = useState(0);
  const [tagText, setTagText] = useState('');

  const form = useForm<CreatePostModel>({
    resolver: zodResolver(postFields),
    defaultValues: DEFAULT_VALUES,
  });

  const post = postQuery.data?.data?.data;
  useEffect(() => {
    if (!post) return;
    const values = dtoToValues(post);
    form.reset(values);
    setTagText((values.tags ?? []).join(', '));
    setEditorKey((key) => key + 1);
  }, [post, form]);

  const isSaving = createMutation.isPending || updateMutation.isPending;
  useUnsavedChangesWarning(form.formState.isDirty && !isSaving);

  const title = form.watch('title');
  const slugValue = form.watch('slug');
  const categoryIds = form.watch('categoryIds') ?? [];
  const slugPreview = slugValue || (isEdit && post && post.title === title ? post.slug : clientSlugify(title || '')) || '…';

  const categories = categoriesQuery.data?.data?.data?.data ?? [];

  const onInvalid = (errors: FieldErrors<CreatePostModel>) => {
    const firstField = Object.keys(errors)[0];
    if (firstField && FIELD_TABS[firstField]) setTab(FIELD_TABS[firstField]);
    toast({ variant: 'destructive', title: 'Fix the highlighted fields before saving' });
  };

  const saveWith = (statusOverride?: PageStatus) =>
    form.handleSubmit(async (values) => {
      const model: CreatePostModel = {
        ...values,
        status: statusOverride ?? values.status,
        // An empty slug means "derive it from the title" - the API does that and de-duplicates.
        slug: values.slug || null,
      };

      const response = isEdit ? await updateMutation.mutateAsync({ id, model }) : await createMutation.mutateAsync(model);
      if (response && (response.status === 200 || response.status === 201) && response.data.data) {
        const saved = response.data.data;
        toast({ variant: 'success', title: `"${saved.title}" ${isEdit ? 'saved' : 'created'}`, description: <span>Status: {saved.status}</span> });
        form.reset(dtoToValues(saved));
        setTagText((saved.tags ?? []).join(', '));
        if (!isEdit) router.replace(`/admin/posts/${saved.id}`);
      } else {
        const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
        toast({ variant: 'destructive', title: 'Could not save the post', description: <span>{error}</span> });
      }
    }, onInvalid)();

  // Tags are typed as a comma-separated line; the model stores them as a trimmed array.
  const commitTags = (text: string) => {
    const tags = text
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    form.setValue('tags', Array.from(new Set(tags)), { shouldDirty: true });
  };

  const toggleCategory = (categoryId: number) => {
    const next = categoryIds.includes(categoryId) ? categoryIds.filter((value) => value !== categoryId) : [...categoryIds, categoryId];
    form.setValue('categoryIds', next, { shouldDirty: true });
  };

  if (isEdit && postQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0">
              <Link href="/admin/posts" aria-label="Back to posts">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 truncate text-lg font-bold">
                <Newspaper className="h-4 w-4 shrink-0 text-muted-foreground" />
                {isEdit ? title || 'Edit post' : 'New post'}
              </h1>
              <p className="truncate text-xs text-muted-foreground">/blog/{slugPreview}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="outline" disabled={isSaving} onClick={() => saveWith(PageStatusEnum.Draft)}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save draft
            </Button>
            <Button type="button" disabled={isSaving} onClick={() => saveWith(PageStatusEnum.Published)}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Publish
            </Button>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="organise">Organise</TabsTrigger>
            <TabsTrigger value="seo">SEO</TabsTrigger>
          </TabsList>

          <TabsContent value="content" className="mt-4">
            <Card className="space-y-4 p-5">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="How we rebuilt the site" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        URL <span className="font-normal text-muted-foreground">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="auto from the title" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="readingMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Reading time <span className="font-normal text-muted-foreground">(minutes)</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder="5"
                          value={field.value ?? ''}
                          onChange={(event) => field.onChange(event.target.value === '' ? null : Number(event.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="excerpt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Excerpt <span className="font-normal text-muted-foreground">(shown in listings)</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder="One or two sentences that sell the piece." {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="featuredImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Featured image</FormLabel>
                    <FormControl>
                      <ImagePicker value={field.value ?? ''} onChange={(url) => field.onChange(url)} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Body</FormLabel>
                    <FormControl>
                      <div className={cn('rounded-md border', form.formState.errors.content && 'border-destructive')}>
                        <CustomEditor key={editorKey} initialData={field.value ?? ''} onChange={(data: string) => field.onChange(data)} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </Card>
          </TabsContent>

          <TabsContent value="organise" className="mt-4">
            <Card className="space-y-5 p-5">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value ?? PageStatusEnum.Draft} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="sm:w-60">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.values(PageStatusEnum).map((value) => (
                          <SelectItem key={value} value={value}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isFeatured"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4 rounded-lg border p-3">
                    <div className="min-w-0">
                      <FormLabel className="text-sm">Featured</FormLabel>
                      <p className="text-xs text-muted-foreground">Pin this post to the top of listings that ask for featured posts.</p>
                    </div>
                    <FormControl>
                      <Switch checked={!!field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div>
                <FormLabel className="text-sm">Categories</FormLabel>
                {categoriesQuery.isPending ? (
                  <Skeleton className="mt-2 h-10 w-full" />
                ) : categories.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No categories yet.{' '}
                    <Link href="/admin/categories" className="font-semibold text-primary hover:underline">
                      Create one
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {categories.map((category) => {
                      const selected = categoryIds.includes(category.id);
                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => toggleCategory(category.id)}
                          aria-pressed={selected}
                          className={cn(
                            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                            selected ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40'
                          )}
                        >
                          {category.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <FormItem>
                <FormLabel>
                  Tags <span className="font-normal text-muted-foreground">(comma separated)</span>
                </FormLabel>
                <FormControl>
                  <Input
                    value={tagText}
                    placeholder="release notes, engineering"
                    onChange={(event) => setTagText(event.target.value)}
                    onBlur={(event) => commitTags(event.target.value)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </Card>
          </TabsContent>

          <TabsContent value="seo" className="mt-4">
            <Card className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="metaTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meta title</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="canonicalUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Canonical URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/blog/post" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="metaDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meta description</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="metaKeywords"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meta keywords</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="robots"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Robots directive</FormLabel>
                      <FormControl>
                        <Input placeholder="index, follow" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="ogTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Open Graph title</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ogImageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Open Graph image</FormLabel>
                      <FormControl>
                        <ImagePicker value={field.value ?? ''} onChange={(url) => field.onChange(url)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="ogDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Open Graph description</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hideFromSearch"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4 rounded-lg border p-3">
                    <div className="min-w-0">
                      <FormLabel className="text-sm">Hide from search engines</FormLabel>
                      <p className="text-xs text-muted-foreground">Keeps the post out of the sitemap and asks crawlers not to index it.</p>
                    </div>
                    <FormControl>
                      <Switch checked={!!field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

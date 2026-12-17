# UI scope: how a screen talks to the API

How `apps/web` fetches and writes data, and how a form page is put together. This is the
pattern already in the codebase — `VehicleType` is the reference implementation, and every
file quoted here is real. Follow it rather than calling `axios` or `fetch` from a component.

**The chain, in one line:**

```
component → hook (React Query) → unitOfService.XService → HttpService (axios) → API
```

Five layers, four files to touch per entity, plus wiring. Nothing skips a layer.

| Layer | Lives in | Owns |
|---|---|---|
| Types | `packages/types/src` | DTOs, models, filter params, Zod validators |
| Service interface | `src/services/interfaces/IXService.ts` | The contract |
| Service | `src/services/XService.ts` | URLs, HTTP verbs, params |
| IoC wiring | `config/types.ts`, `config/ioc.ts`, `UnitOfService.ts` | One resolvable object |
| Hook | `src/hooks/service-hooks/useXService.ts` | Caching, invalidation, loading state |
| Screen | `src/components/features/x/` | Form state, validation, user feedback |

---

## 0. Types come first, and they live in `@cms/types`

Neither app has `dtos/`, `models/`, `params/` or `enums/` folders. A type used by a
controller *and* a form lives once, in `packages/types`, and both import it. That is what
makes the API and the form impossible to drift apart — the form validates with the exact
schema the controller validates with.

For one entity you normally add four things:

```
packages/types/src/dto/widget.dto.ts          WidgetDto           — what the API returns
packages/types/src/model/widget.model.ts      CreateWidgetModel   — what a form submits
                                              UpdateWidgetModel
packages/types/src/params/widget.params.ts    WidgetFilterParams  — query string shape
packages/types/src/validator/widget.validator.ts  widgetFields    — the Zod schema
```

Then export them from `packages/types/src/index.ts` (exports are hand-picked; nothing is
re-exported automatically).

Two rules that bite if you miss them:

- **Run `npm run build:types` after editing anything under `packages/types/src`.** The
  package compiles to CommonJS in `dist/`, and both apps read `dist/`. Skip this and you
  are debugging stale types.
- **Never import `@cms/types` from inside the package itself** — use a relative path, or
  the first build of a clean checkout fails.

A response DTO types timestamps as `Date | string`, because the API builds them from Prisma
`Date`s and the browser receives ISO strings.

### Paging params are `page` / `recordPerPage` / `showAllRecords`

Not `pageIndex`/`pageSize`. See `packages/types/src/params/page.params.ts`. Every list
filter extends it.

---

## 1. The service interface

`src/services/interfaces/IWidgetService.ts`. One method per endpoint. The return type is
always `Promise<AxiosResponse<Response<T>>>` — the full axios response, not the unwrapped
body, because the screens read `response.status` to decide what to do.

```ts
import { CreateWidgetModel, CustomResponse as Response, ListResponseDto, UpdateWidgetModel, WidgetDto, WidgetFilterParams } from '@cms/types';
import { AxiosResponse } from 'axios';

export default interface IWidgetService {
  getAll(params?: WidgetFilterParams): Promise<AxiosResponse<Response<ListResponseDto<WidgetDto>>>>;
  getById(id: number | string): Promise<AxiosResponse<Response<WidgetDto>>>;
  create(model: CreateWidgetModel): Promise<AxiosResponse<Response<WidgetDto>>>;
  update(id: number | string, model: UpdateWidgetModel): Promise<AxiosResponse<Response<WidgetDto>>>;
  delete(id: number | string): Promise<AxiosResponse<Response<WidgetDto>>>;
}
```

`CustomResponse<T>` is `{ success, message, data }`. A list endpoint's `data` is
`ListResponseDto<T>` — `{ totalRecord, data }` — so a list screen reads
`response.data.data.data`. That third `.data` is not a typo; it is
`axios → envelope → list`.

## 2. The service

`src/services/XService.ts`. `@injectable()`, takes `IHttpService` from the container, and
does nothing but map a method to a URL. No business logic, no toasts, no state.

```ts
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { CreateWidgetModel, CustomResponse as Response, ListResponseDto, WidgetDto, WidgetFilterParams } from '@cms/types';
import { AxiosResponse } from 'axios';
import { injectable } from 'inversify';
import IHttpService from './interfaces/IHttpService';
import IWidgetService from './interfaces/IWidgetService';

@injectable()
export default class WidgetService implements IWidgetService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  getAll(params?: WidgetFilterParams): Promise<AxiosResponse<Response<ListResponseDto<WidgetDto>>>> {
    return this.httpService.call().get<ListResponseDto<WidgetDto>, AxiosResponse<Response<ListResponseDto<WidgetDto>>>>('/widgets', { params });
  }

  create(model: CreateWidgetModel): Promise<AxiosResponse<Response<WidgetDto>>> {
    return this.httpService.call().post<WidgetDto, AxiosResponse<Response<WidgetDto>>>('/widgets', model);
  }

  // ...getById, update, delete
}
```

### `call()` vs `externalCall()`

`HttpService.call()` is for anything behind a login. It:

- sets the `clientId` header (must match the API's `CLIENT_ID`),
- attaches `Bearer localStorage['at']`,
- treats any status under 500 as a resolved response (so a 400 or 404 arrives in the
  `then`, not the `catch`),
- on a **401**, refreshes the token via NextAuth's `getSession()` and retries the original
  request once; if the refresh fails it force-logs-out,
- on a **403**, redirects to `/access-denied`.

`HttpService.externalCall()` is for sign-up, login and refresh only: same base URL and
`clientId`, **no** bearer token and **no** 401 interceptor — a 401 there is a real answer
about the credentials, not an expired session to renew.

Because `validateStatus` resolves everything below 500, **a failed request is not an
exception.** Check `response.status` yourself; don't rely on `try/catch` for a 400.

## 3. Wire it into the container

Four edits, all mechanical:

```ts
// config/types.ts
IWidgetService: Symbol.for('IWidgetService'),

// config/ioc.ts
container.bind<IWidgetService>(TYPES.IWidgetService).to(WidgetService);

// services/interfaces/IUnitOfService.ts
WidgetService: IWidgetService;

// services/UnitOfService.ts  — field, constructor default param, and assignment
public WidgetService: IWidgetService;
widgetService = container.get<IWidgetService>(TYPES.IWidgetService),
this.WidgetService = widgetService;
```

After this, any screen reaches it as `unitOfService.WidgetService`.

## 4. The hook

`src/hooks/service-hooks/useWidgetService.ts`. This is where caching and invalidation live
— and the only place they live. Copy `useVehicleTypeService.ts`.

```ts
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateWidgetModel, UpdateWidgetModel, WidgetFilterParams } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const useGetAllWidgets = (params?: WidgetFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['WidgetService.getAll', params],
    queryFn: () => unitOfService.WidgetService.getAll(params),
    enabled,
  });
};

const useGetWidgetById = (id: number | string, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  return useQuery({
    queryKey: ['WidgetService.getById', id],
    queryFn: () => unitOfService.WidgetService.getById(id),
    enabled: enabled && !!id,
  });
};

const useCreateWidget = () => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (model: CreateWidgetModel) => unitOfService.WidgetService.create(model),
    onSettled: (response) => {
      if (response && response.status === 201) {
        queryClient.invalidateQueries({ queryKey: ['WidgetService.getAll'] });
      }
    },
    onError: (error) => error,
  });
};

export { useGetAllWidgets, useGetWidgetById, useCreateWidget /* , useUpdateWidget, useDeleteWidget */ };
```

Conventions that matter:

- **Query keys are `['<Service>.<method>', ...args]`.** Always that shape. The list key is
  what every mutation invalidates, so a stray key means a stale table after a save.
- **Invalidate in `onSettled`, gated on the status** — `201` for create, `200` for update
  and delete. `onSettled` runs on success *and* failure, and the status gate is what stops
  a failed save from refetching for no reason.
- **An update hook takes one object**, because `useMutation` passes a single argument:
  `mutationFn: ({ id, model }: { id: number | string; model: UpdateWidgetModel }) => ...`.
- **`enabled`** keeps a detail query from firing with an id of `0` on a create form.

### Where the data actually is

A list response is nested three deep — `axios.data` → envelope `.data` → list `.data` —
so unwrap it once at the top of the component and never repeat the chain. This is exactly
what `features/vehicle-types/index.tsx` does:

```ts
const listQuery = useGetAllWidgets(params);

const result = listQuery.data?.data?.data;        // ListResponseDto<WidgetDto> | undefined
const widgets: WidgetDto[] = result?.data ?? [];  // the rows
const total = result?.totalRecord ?? 0;           // for the pager

listQuery.isLoading                               // first load
listQuery.isError                                 // network / 5xx only — a 400 resolves
```

A detail response is one level shallower: `getWidget.data?.data.data` is the `WidgetDto`.

Build `params` with `useMemo` keyed on the filter and the page, as that file does.
The params object is part of the query key, so a new object identity on every render
means a refetch on every render.

---

## 5. The form page

Reference: `src/components/features/vehicle-types/add-edit/index.tsx`.

**Stack:** `react-hook-form` + the local `zodResolver` + shadcn `Form*` components + a Zod
schema from `@cms/types`.

### Use the local resolver, not the package one

```ts
import { zodResolver } from '@/lib/zod-resolver';   // ← this one
// NOT: import { zodResolver } from '@hookform/resolvers/zod';
```

`@hookform/resolvers@3.x` was written for Zod v3 and detects a validation error with
`err.errors != null`. Zod v4 renamed that to `.issues`, so the packaged resolver rethrows:
you get an unhandled `ZodError` in the console and **a form that silently refuses to submit
with no field messages**. `src/lib/zod-resolver.ts` uses `safeParseAsync` and reads
`.issues`. This is the single most common way to lose an hour on this codebase.

### Skeleton

```tsx
'use client';

export default function ManageWidget({ id, isOpen, onClose }: { id?: number; isOpen: boolean; onClose: (refresh: boolean) => void }) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const isEdit = !!id && id > 0;

  const createWidget = useCreateWidget();
  const updateWidget = useUpdateWidget();
  const getWidget = useGetWidgetById(id ?? 0, isEdit);

  const form = useForm<CreateWidgetModel>({
    resolver: zodResolver(widgetFields),
    defaultValues: DEFAULT_VALUES,       // a module-level const, never inline
  });
  const { reset, formState: { isDirty } } = form;

  // Fill the form once the record arrives. `reset` (not setValue) so the form is
  // clean afterwards and `isDirty` means "the user changed something".
  useEffect(() => {
    if (getWidget.status === 'success' && getWidget.data?.data.data) {
      reset({ name: getWidget.data.data.data.name /* ...one line per field */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getWidget.status, getWidget.data?.data?.data]);

  const isSaving = createWidget.isPending || updateWidget.isPending;
  useUnsavedChangesWarning(isDirty && !isSaving);

  const save = async (model: CreateWidgetModel) => {
    const response = isEdit ? await updateWidget.mutateAsync({ id: id!, model }) : await createWidget.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201) && response.data.data) {
      toast({ variant: 'success', title: `"${response.data.data.name}" ${isEdit ? 'updated' : 'created'}` });
      reset(model);          // the saved values become the new clean baseline
      onClose(true);         // true = the list should refetch
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save', description: <span>{error}</span> });
    }
  };

  const submit = form.handleSubmit(
    (model) => save(model),
    (errors) => {
      // Second callback: validation failed. Open any collapsed section holding a bad
      // field, or the user sees a dead Save button and no message.
      if (errors.slug || errors.description) setMoreOpen(true);
    }
  );
```

### The seven rules this encodes

1. **Validate with the shared schema.** `widgetFields` is the same object the API's
   `validate(...)` middleware uses. Don't write a second schema in the web app.
2. **`DEFAULT_VALUES` is a module-level const.** An inline object is a new reference each
   render and will fight `reset`.
3. **Fill with `reset`, not `setValue`.** `reset` sets the baseline, so `isDirty` then
   means "the user changed something", which is what the leave-warning depends on.
4. **A non-2xx is a normal response.** Branch on `response.status`; never assume `catch`.
5. **Never render a raw error.** `unitOfService.ErrorHandlerService.getErrorMessage()`
   unwraps `errors[]` → `message` → a generic fallback, and in production refuses to dump
   an unrecognised payload.
6. **Use `handleSubmit`'s second callback.** It is the only hook you get for "the user
   pressed Save and nothing happened" — reveal the offending section.
7. **Guard the three states before the form:** `isEdit && isLoading` → skeleton,
   `isEdit && isError` → a short message, otherwise → the form.

### Loading, empty and error are not optional

Every screen renders all four states. Admin screens use `Skeleton`; the taxi portals use
the shared `LoadingState` / `EmptyState` / `ErrorState` in
`src/components/taxi/ui/index.tsx`.

---

## 6. The UI layer: a management module

`src/components/features/categories/` is the reference. Copy its shape for any new
management screen; the names below are the convention, not a suggestion.

```
components/features/categories/
├── index.tsx            CategoryList — the page. Owns filter/page state and the queries.
├── columns.tsx          useCategoryColumns() — the table's ColumnDef[], nothing else.
├── filter.tsx           CategoryFilter — wires the shared ListToolbar; exports the
│                        filter value type + DEFAULT_*_FILTER.
├── listing-wrapper.tsx  The width/padding shell the route renders.
└── add-edit/
    ├── index.tsx        ManageCategory — one dialog for Add, Edit and View.
    └── view.tsx         CategoryView — the read-only body.
```

The route file itself stays thin — it renders `listing-wrapper.tsx` and nothing more.

**Why five files and not one:** `index.tsx` holds state and data, `columns.tsx` holds
presentation, `filter.tsx` holds the filter contract. Keeping the column definitions out
of the page is what lets the same columns feed a table view and a card view (categories
does exactly this). Presentation stays separate from business logic.

### The page's own responsibilities

`CategoryList` is the only place that knows about paging and filtering:

1. **Seed state from the URL on first render**, then own it. A shared link opens on the
   same view; after that the page is in charge.
2. **Build `params` with `useMemo`** keyed on `[filter, page, pageSize]`.
3. **Reset to page 1 on any filter change** — `updateFilter` does this. Without it a
   narrower result set strands the user on an empty page.
4. **Tell the table it is manual.** The API already paged, sorted and filtered, so
   `manualFiltering`, `manualPagination` and `manualSorting` are all `true` and the table
   just renders the page it is handed. Forget these and TanStack will re-page your page.

```ts
const table = useCustomDataTable({
  columns,
  data: categories,
  manualFiltering: true,
  manualPagination: true,
  manualSorting: true,
  pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1))),
  pagination: { pageIndex: page - 1, pageSize },   // the table is 0-based, the API is 1-based
  sorting: [{ id: filter.sortBy, desc: filter.sortDirection === 'DESC' }],
});
```

`pageIndex: page - 1` is not optional — mixing the two bases is the classic off-by-one here.

## 7. The table stack

`src/components/Table/` — five files, built on TanStack Table v8 over the shadcn `Table`
primitives.

| File | What it is |
|---|---|
| `data-table.tsx` | `CustomDataTable` — renders a table instance. Owns the loading skeleton and the empty row. |
| `data-table-column-header.tsx` | A sortable header cell |
| `data-table-pagination.tsx` | Table-internal pager (per-page + arrows) |
| `data-table-view-options.tsx` | The show/hide-columns dropdown |
| `global-data-table-filter.tsx` | Client-side global filter box |

`useCustomDataTable` (`src/hooks/use-custom-table.ts`) builds the instance.

```tsx
<CustomDataTable
  columns={columns}
  table={table}
  isLoading={listQuery.isPending}
  flush                              // drops the border/radius when inside a Card
  emptyMessage={<EmptyRow filtered={isFiltered} />}
/>
```

Three things it already does, so don't hand-roll them:

- **Loading** renders five skeleton rows shaped to your columns.
- **Empty** renders `emptyMessage` across the full width. Pass a node that distinguishes
  "nothing matches these filters" from "nothing exists yet" — they need different advice.
- **Per-column classes** come from `meta`: `{ thClassName, tdClassName }`. This is how you
  hide a column on small screens (`'hidden md:table-cell'`) or right-align the actions
  column. **Do not style cells inline** — put it in `meta`.

### Writing `columns.tsx`

Return `ColumnDef[]` from a `useMemo` hook that takes the row callbacks as arguments:

```tsx
export const useCategoryColumns = (
  parentNames: Map<number, string>,
  editRecord: (id: number) => void,
  deleteRecord: (id: number) => void,
  viewRecord?: (id: number) => void
) => useMemo<ColumnDef<CategoryResponseDto>[]>(() => [ /* ... */ ], [parentNames, editRecord, deleteRecord, viewRecord]);
```

Conventions in the existing columns:

- A shared `HEADER` const for header typography, so every table's headers match.
- `enableSorting: false` on every column **when the page sorts through the toolbar**
  instead of the headers — which is what categories does. Keep `meta.sortingKey` so the
  mapping to the API's sort field stays visible.
- The first cell is the record's identity (thumbnail + name + a line of context) and its
  name is a `button` that opens the detail — not a whole-row click, which fights the
  action buttons.
- The last column is `actions`, `header: () => <span className="sr-only">Actions</span>`,
  right-aligned icon `Button`s with `aria-label` **and** `title` on each.
- Guard destructive actions on state: delete only renders while `deletedAt == null`.

## 8. The reusable components that already exist

Before building a "DataTable" or a "PageHeader", check this table. Almost everything on a
typical wishlist is already here — extend these rather than adding a second one.

| Common name | Use this | Where |
|---|---|---|
| DataTable | `CustomDataTable` + `useCustomDataTable` | `components/Table/data-table.tsx`, `hooks/use-custom-table.ts` |
| TableToolbar / TableFilters | `ListToolbar` — search, status, sort, view switch, reset, plus `leading`/`trailing` slots | `components/common/list-toolbar` |
| SearchInput | `SearchBox` (debounced, exported from the toolbar) | `components/common/list-toolbar` |
| Pagination | `ListPagination` | `components/common/list-pagination` |
| PageHeader | `ListPageHeader` (icon, title, count line, actions) | `components/common/list-page-header` |
| ConfirmDialog | `ConfirmBox` | `components/common/confirm-box` |
| FormField | shadcn `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage` | `components/ui/form` |
| FormSelect | `SelectSearch` / `SelectSearchMulti` (searchable), or shadcn `Select` | `components/common/select-search` |
| StatusBadge | `StatusBadge` | `components/common/status-badge` |
| DateRangePicker | `DateRangePicker` | `components/common/date-range-picker` |
| Grid/table toggle | `ViewSwitch` + `readStoredView`/`storeView` | `components/common/view-switch` |
| Card hover actions | `CardAction` | `components/common/card-action` |
| Created/updated stamps | `RecordTimestamps` | `components/common/record-timestamps` |
| Image upload | `SingleImageUpload` | `components/common/admin-media` |
| Section grouping in a form | `FormSection` | `components/common/form-section.tsx` |

The taxi portals have a parallel, smaller set in `components/taxi/ui/index.tsx`
(`Button`, `Badge`, `Card`, `LoadingState`, `EmptyState`, `ErrorState`, `PageHeader`,
`Stat`). That set is deliberately separate: it is on the fixed `brand`/`ink` palette the
public site uses, not the admin's theme tokens. Don't mix the two in one screen.

### Styling rules

- No inline CSS, no hardcoded colours or spacing. Use theme tokens and `cn()`.
- Per-cell styling goes through column `meta`, not `style`.
- Reach for a variant before a `className` override.

## 9. The list page recipe

```tsx
<ListPageHeader icon={FolderTree} title="Categories" description={`${total} categories`}
  actions={<Button onClick={openAdd}><Plus /> Add category</Button>} />

<CategoryFilter value={filter} onChange={updateFilter} onReset={resetFilter}
  view={view} onViewChange={changeView} total={total} loading={listQuery.isFetching} />

<Card size="sm"><ListPagination page={page} pageSize={pageSize} total={total} … /></Card>

{listQuery.isError ? <ErrorCard />
  : view === 'table' ? <Card flush><CustomDataTable … /></Card>
  : showSkeleton ? <SkeletonGrid />
  : rows.length === 0 ? <EmptyCard filtered={isFiltered} />
  : <CardGrid />}

{total > pageSize && <Card size="sm"><ListPagination … /></Card>}

{/* dialogs last, each mounted only while open */}
```

Two details worth copying:

- **Dim, don't blank, on refetch.** `isPending` (first load) shows the skeleton;
  `isFetching` (a filter change) only applies `opacity-60`, so the table doesn't flash.
- **Mount dialogs conditionally** (`{showEditModal && editId && <Manage… />}`) so each
  opens with fresh state instead of stale form values.

## 10. Public pages are different — they fetch on the server

`HttpService` is browser-only (it reads `localStorage`). Public pages that need content in
the initial HTML for SEO — `(cms)/[slug]`, `(pages)/blog`, `(pages)/blog/[slug]`,
`app/sitemap.ts` — call the API with plain `fetch` in a server component instead.

Two things to get right there:

- Raise `notFound()` **inside `generateMetadata` as well as the component**. Metadata
  resolves first; a later `notFound()` leaves the response committed as a 200.
- Catch and fall back. `src/lib/public-menus.ts` returns `[]` on any failure, which is why
  a production build still succeeds when the API is unreachable.

## 11. Route handlers under `src/app/api/*`

Anything touching a server secret (Cloudinary) goes in a route handler, and the handler
**must** call `getServerSession(authOptions)` first. See `admin-media/*` and
`images/sign-cloudinary-params` for the pattern. Secrets never get the `NEXT_PUBLIC_`
prefix.

The same applies to a third-party call that is rate-limited rather than secret: the
geocoding and routing proxies under `api/geo/*` hold no key, but they are session-gated
all the same, because an open proxy is someone else's quota.

---

## Checklist for a new entity

```
[ ] packages/types: dto, model, params, validator  → exported from index.ts
[ ] npm run build:types
[ ] services/interfaces/IWidgetService.ts
[ ] services/WidgetService.ts
[ ] config/types.ts          symbol
[ ] config/ioc.ts            binding
[ ] IUnitOfService.ts        field
[ ] UnitOfService.ts         field + ctor param + assignment
[ ] hooks/service-hooks/useWidgetService.ts
[ ] components/features/widgets/index.tsx            page: state + queries
[ ] components/features/widgets/columns.tsx          useWidgetColumns()
[ ] components/features/widgets/filter.tsx           wires ListToolbar
[ ] components/features/widgets/listing-wrapper.tsx  width shell
[ ] components/features/widgets/add-edit/index.tsx   Add / Edit / View dialog
[ ] reuse ListPageHeader, ListToolbar, ListPagination, CustomDataTable, ConfirmBox
[ ] all four states: loading, empty, filtered-empty, error
[ ] data/sidebarMenu.tsx     entry, with the roles that may see it
[ ] npx tsc --noEmit && npx next lint
```

## Things that will waste your time

| Symptom | Cause |
|---|---|
| Form won't submit, no messages, `ZodError` in console | Imported `zodResolver` from `@hookform/resolvers/zod` instead of `@/lib/zod-resolver` |
| Types look stale after editing `packages/types` | Didn't run `npm run build:types` |
| `catch` never fires on a 400 | `validateStatus` resolves everything under 500 — branch on `response.status` |
| Table doesn't refresh after a save | Mutation's `invalidateQueries` key doesn't match the list's `queryKey` |
| Everything 401s | `clientId` header missing or `NEXT_PUBLIC_API_CLIENT_ID` ≠ the API's `CLIENT_ID` |
| Paging ignored | Sent `pageIndex`/`pageSize`; the API wants `page`/`recordPerPage` |
| `isDirty` always true | Filled the form with `setValue` instead of `reset` |
| Detail query fires on a create form | Forgot `enabled: isEdit` |
| Table shows one row, or re-pages the page | Missing `manualPagination` / `manualSorting` / `manualFiltering` on `useCustomDataTable` |
| Pager is one page out | `pageIndex` is 0-based, `page` is 1-based — pass `page - 1` |
| Table flashes on every filter change | Keyed the skeleton off `isFetching`; use `isPending` and dim with `isFetching` |
| Edit dialog opens with the last record's values | Dialog stayed mounted; render it only while open |

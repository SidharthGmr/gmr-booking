'use client';

import ConfirmBox from '@/components/common/confirm-box';
import ListPagination from '@/components/common/list-pagination';
import { ListView, readStoredView, storeView } from '@/components/common/view-switch';
import { CustomDataTable } from '@/components/Table/data-table';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/use-toast';
import config from '@/config';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';

import { useDeleteUserById, useGetAllUserList, useSetUserPassword, useUpdateUserRole } from '@/hooks/service-hooks/useUserList.service.hook';
import { useCustomDataTable } from '@/hooks/use-custom-table';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { Role, ROLE_LABELS, Roles, UserListParams, UserDto } from '@cms/types';
import { useSession } from 'next-auth/react';
import { Users } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useUserColumns } from './columns';
import UserCard from './user-card';
import EditUserProfile from './edit-profile';
import UserListFilter, { DEFAULT_USER_FILTER, UserFilterValue, UserStatus } from './filter';

// `p-0` alone loses to the Card's own `md:p-5` in tailwind-merge (different variant).
const FLUSH_CARD = 'p-0 md:p-0';

const GRID = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';
const VIEW_STORAGE_KEY = 'users.view';

// What the role dropdown offers. CUSTOMER and DRIVER are deliberately absent: those
// roles carry rows of their own (driver records, ride history) that a dropdown must
// not silently detach - the API refuses them for the same reason.
const ASSIGNABLE_ROLES: Role[] = [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR, Roles.USER, Roles.FLEET_OWNER];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();

export default function GetAllUserss({ role }: { role?: string }) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const searchParams = useSearchParams();

  // Cards are the default view; the stored preference is applied after mount so server and first client render agree.
  const [view, setView] = useState<ListView>('grid');
  useEffect(() => {
    const stored = readStoredView(VIEW_STORAGE_KEY);
    if (stored) setView(stored);
  }, []);

  const changeView = (next: ListView) => {
    setView(next);
    storeView(VIEW_STORAGE_KEY, next);
  };

  // The URL seeds the first render so a shared link opens on the same view; after that the page owns the state.
  const [filter, setFilter] = useState<UserFilterValue>(() => {
    const from = searchParams.get('startDate');
    const to = searchParams.get('endDate');
    const direction = searchParams.get('sortDirection')?.toUpperCase();
    return {
      search: searchParams.get('search') ?? DEFAULT_USER_FILTER.search,
      status: (searchParams.get('status') as UserStatus) || DEFAULT_USER_FILTER.status,
      role: role ?? searchParams.get('role') ?? DEFAULT_USER_FILTER.role,
      dateRange: from || to ? { from: from ? new Date(from) : undefined, to: to ? new Date(to) : undefined } : undefined,
      sortBy: searchParams.get('sortBy') ?? DEFAULT_USER_FILTER.sortBy,
      sortDirection: direction === 'ASC' || direction === 'DESC' ? direction : DEFAULT_USER_FILTER.sortDirection,
    };
  });
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [pageSize, setPageSize] = useState(() => Number(searchParams.get('recordPerPage')) || config.recordPerPage);

  const params = useMemo<UserListParams>(
    () => ({
      search: filter.search || undefined,
      status: filter.status || undefined,
      role: filter.role || undefined,
      startDate: filter.dateRange?.from ? startOfDay(filter.dateRange.from) : undefined,
      endDate: filter.dateRange?.to ? endOfDay(filter.dateRange.to) : undefined,
      sortBy: filter.sortBy,
      sortDirection: filter.sortDirection,
      page,
      recordPerPage: pageSize,
    }),
    [filter, page, pageSize]
  );

  const listQuery = useGetAllUserList(params);
  const deleteMutation = useDeleteUserById();
  const roleMutation = useUpdateUserRole();
  const passwordMutation = useSetUserPassword();

  // Role and password sit behind super-admin-only API routes; the row buttons only
  // appear for someone the API would not turn away.
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === Roles.SUPER_ADMIN;

  const [roleTarget, setRoleTarget] = useState<UserDto | null>(null);
  const [nextRole, setNextRole] = useState<Role>(Roles.USER);
  const [passwordTarget, setPasswordTarget] = useState<UserDto | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const result = listQuery.data?.data?.data;
  const users: UserDto[] = useMemo(() => result?.data ?? [], [result]);
  const total = result?.totalRecord ?? 0;

  const { showModal: showEditModal, openModal: openEditModal, closeModal: closeEditModal, uniqueId: editId } = useModalShowHide();
  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteId } = useModalShowHide();

  // Paging and sorting are already applied by the API, so the table is told it is manual and simply renders the page it is given.
  const columns = useUserColumns(
    (id) => openEditModal(id),
    (id) => openDeleteModal(id),
    isSuperAdmin
      ? (user) => {
          setNextRole((user.role as Role) ?? Roles.USER);
          setRoleTarget(user);
        }
      : undefined,
    isSuperAdmin
      ? (user) => {
          setNewPassword('');
          setConfirmPassword('');
          setPasswordTarget(user);
        }
      : undefined
  );
  const table = useCustomDataTable({
    columns,
    data: users,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1))),
    pagination: { pageIndex: page - 1, pageSize },
    sorting: [{ id: filter.sortBy, desc: filter.sortDirection === 'DESC' }],
  });

  // Any change to what is being listed sends the user back to page 1, otherwise a narrower result set can leave them on an empty page.
  const updateFilter = (patch: Partial<UserFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter({ ...DEFAULT_USER_FILTER, role: role ?? '' });
    setPage(1);
  };

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleDelete = async (id: string) => {
    const response = await deleteMutation.mutateAsync(id);
    if (response && (response.status === 204 || response.status === 200)) {
      toast({ variant: 'success', title: 'User deleted' });
      listQuery.refetch();
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
    closeDeleteModal(true);
  };

  const handleRoleSubmit = async () => {
    if (!roleTarget) return;
    const response = await roleMutation.mutateAsync({ userId: roleTarget.usersId, role: nextRole });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Role updated', description: `${roleTarget.name} is now ${ROLE_LABELS[nextRole] ?? nextRole}.` });
      setRoleTarget(null);
      listQuery.refetch();
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not change the role', description: <span>{error}</span> });
    }
  };

  const passwordTooShort = newPassword.length > 0 && newPassword.length < 8;
  const passwordsDiffer = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const passwordReady = newPassword.length >= 8 && newPassword === confirmPassword;

  const handlePasswordSubmit = async () => {
    if (!passwordTarget || !passwordReady) return;
    const response = await passwordMutation.mutateAsync({ userId: passwordTarget.usersId, password: newPassword });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Password set', description: 'Their existing sessions were signed out.' });
      setPasswordTarget(null);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not set the password', description: <span>{error}</span> });
    }
  };

  const isFiltered = filter.search !== '' || filter.status !== null || (!role && filter.role !== '') || !!filter.dateRange;
  const showSkeleton = listQuery.isPending;

  return (
    <div className="space-y-4">
      <UserListFilter
        value={filter}
        onChange={updateFilter}
        onReset={resetFilter}
        view={view}
        onViewChange={changeView}
        total={listQuery.isPending ? undefined : total}
        loading={listQuery.isFetching}
        lockedRole={role}
      />

      <Card size="sm">
        <ListPagination page={page} pageSize={pageSize} total={total} loading={listQuery.isFetching} onPageChange={setPage} onPageSizeChange={changePageSize} />
      </Card>

      {listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load users</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
        </Card>
      ) : view === 'table' ? (
        <Card className={cn(FLUSH_CARD, 'overflow-hidden', listQuery.isFetching && !showSkeleton && 'opacity-60 transition-opacity')}>
          <CustomDataTable
            columns={columns}
            table={table}
            isLoading={showSkeleton}
            flush
            emptyMessage={
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <Users className="h-6 w-6 text-muted-foreground/40" />
                <span className="text-sm">{isFiltered ? 'No users match these filters.' : 'No users yet.'}</span>
              </div>
            }
          />
        </Card>
      ) : showSkeleton ? (
        <div className={GRID} aria-busy="true" aria-label="Loading users">
          {Array.from({ length: Math.min(pageSize, 12) }).map((_, i) => (
            <Card key={i} className={cn(FLUSH_CARD, 'overflow-hidden border')}>
              <Skeleton className="h-16 w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="-mt-10 h-16 w-16 rounded-full" />
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-2.5 w-1/3" />
                <Skeleton className="h-9 w-full" />
              </div>
            </Card>
          ))}
        </div>
      ) : users.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <div className="rounded-full bg-muted p-4 text-muted-foreground">
            <Users className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold">{isFiltered ? 'No users match these filters' : 'No users yet'}</p>
            <p className="text-xs text-muted-foreground">{isFiltered ? 'Try a different search, role, status or date range.' : 'Use "Add user" above to create the first one.'}</p>
          </div>
        </Card>
      ) : (
        <div className={cn(GRID, listQuery.isFetching && 'opacity-60 transition-opacity')} aria-busy={listQuery.isFetching}>
          {users.map((user) => (
            <UserCard key={user.usersId} user={user} onEdit={() => openEditModal(user.usersId)} onDelete={() => openDeleteModal(user.usersId)} />
          ))}
        </div>
      )}

      {total > pageSize && (
        <Card size="sm">
          <ListPagination page={page} pageSize={pageSize} total={total} loading={listQuery.isFetching} onPageChange={setPage} onPageSizeChange={changePageSize} />
        </Card>
      )}

      {showEditModal && editId && (
        <EditUserProfile
          isOpen={showEditModal}
          onClose={(refresh) => {
            closeEditModal(refresh);
            if (refresh) listQuery.refetch();
          }}
          userId={editId.toString()}
        />
      )}

      {showDeleteModal && deleteId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={() => handleDelete(deleteId.toString())}
          heading="Delete user"
          loading={deleteMutation.isPending}
          bodyText="Delete this account? They will lose access immediately. Orders and history they are attached to are kept."
        />
      )}

      {/* Super admin: move the account to another role. */}
      <Dialog open={!!roleTarget} onOpenChange={(open) => !open && setRoleTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change role</DialogTitle>
            <DialogDescription>
              {roleTarget ? `${roleTarget.name} (${roleTarget.email}) ` : ''}keeps the account and its history; only what they are allowed to do changes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="next-role">Role</Label>
            <Select value={nextRole} onValueChange={(value) => setNextRole(value as Role)}>
              <SelectTrigger id="next-role">
                <SelectValue placeholder="Pick a role" />
              </SelectTrigger>
              <SelectContent>
                {ASSIGNABLE_ROLES.map((assignable) => (
                  <SelectItem key={assignable} value={assignable}>
                    {ROLE_LABELS[assignable] ?? assignable}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRoleTarget(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleRoleSubmit} disabled={roleMutation.isPending || !roleTarget || nextRole === roleTarget.role}>
              {roleMutation.isPending ? 'Saving…' : 'Change role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Super admin: set a password outright. The API stores only the hash and signs
          every session the account holds out, so the old password dies on the spot. */}
      <Dialog open={!!passwordTarget} onOpenChange={(open) => !open && setPasswordTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set a new password</DialogTitle>
            <DialogDescription>
              {passwordTarget ? `${passwordTarget.name} (${passwordTarget.email}) ` : ''}is signed out everywhere and uses this password from now on.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="admin-new-password">New password</Label>
              <Input id="admin-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              {passwordTooShort && <p className="text-xs text-destructive">At least 8 characters.</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-confirm-password">Confirm password</Label>
              <Input
                id="admin-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {passwordsDiffer && <p className="text-xs text-destructive">The two entries do not match.</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPasswordTarget(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={handlePasswordSubmit} disabled={!passwordReady || passwordMutation.isPending}>
              {passwordMutation.isPending ? 'Saving…' : 'Set password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

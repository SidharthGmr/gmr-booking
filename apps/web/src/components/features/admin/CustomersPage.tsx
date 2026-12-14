import { UserStatus, type IUser } from '@taxi/shared';
import { Users } from 'lucide-react';
import { useState } from 'react';
import { UserStatusBadge } from '@/components/common/StatusBadge';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  FilterChips,
  PageHeader,
  Pagination,
  SearchInput,
  type Column,
} from '@/components/ui';
import { useListParams } from '@/hooks/useListParams';
import { useUpdateUserStatus, useUsers } from '@/hooks/service-hooks/useUserService';
import { formatDate } from '@/lib/utils';

export function CustomersPage() {
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ status?: UserStatus }>({});
  const { data, isLoading, error, refetch } = useUsers({ ...params, role: 'CUSTOMER' });
  const updateStatus = useUpdateUserStatus();
  const [target, setTarget] = useState<IUser | null>(null);

  const columns: Column<IUser>[] = [
    {
      key: 'name',
      header: 'Customer',
      cell: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.name} size="sm" />
          <div>
            <p className="font-semibold text-ink-900">{u.name}</p>
            <p className="text-xs text-ink-500">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', hideOnMobile: true, cell: (u) => u.phone },
    { key: 'joined', header: 'Joined', hideOnMobile: true, cell: (u) => formatDate(u.createdAt, false) },
    { key: 'status', header: 'Status', cell: (u) => <UserStatusBadge status={u.status} /> },
    {
      key: 'action',
      header: '',
      className: 'text-right',
      cell: (u) => (
        <Button size="sm" variant={u.status === 'ACTIVE' ? 'secondary' : 'dark'} onClick={() => setTarget(u)}>
          {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
        </Button>
      ),
    },
  ];

  const suspending = target?.status === 'ACTIVE';

  return (
    <>
      <PageHeader title="Customers" description="Manage rider accounts." actions={<SearchInput value={search} onChange={setSearch} placeholder="Search name, email, phone" />} />
      <div className="mb-4">
        <FilterChips
          value={filters.status}
          onChange={(v) => setFilter('status', v)}
          options={[
            { value: UserStatus.ACTIVE, label: 'Active' },
            { value: UserStatus.BLOCKED, label: 'Suspended' },
          ]}
        />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(u) => u.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          empty={{ icon: <Users className="h-6 w-6" />, title: 'No customers found', description: 'Try a different search or filter.' }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>
      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        title={suspending ? 'Suspend this account?' : 'Reactivate this account?'}
        description={
          suspending
            ? `${target?.name} will be signed out and won’t be able to book rides until reactivated.`
            : `${target?.name} will be able to sign in and book rides again.`
        }
        confirmLabel={suspending ? 'Suspend' : 'Reactivate'}
        tone={suspending ? 'danger' : 'primary'}
        loading={updateStatus.isPending}
        onConfirm={() =>
          target &&
          updateStatus.mutate(
            { id: target.id, status: suspending ? 'BLOCKED' : 'ACTIVE' },
            { onSuccess: () => setTarget(null) },
          )
        }
      />
    </>
  );
}

'use client';
import ConfirmBox from '@/components/common/confirm-box';
import ListPageHeader from '@/components/common/list-page-header';
import ListPagination from '@/components/common/list-pagination';
import { CustomDataTable } from '@/components/Table/data-table';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import config from '@/config';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useDeleteDriver, useGetAllDrivers } from '@/hooks/service-hooks/useDriverService';
import { useCustomDataTable } from '@/hooks/use-custom-table';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { DriverFilterParams, DriverListItemDto } from '@cms/types';
import { ContactRound, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import ManageDriver from './add-edit';
import { useDriverColumns } from './columns';
import DriverFilter, { DEFAULT_DRIVER_FILTER, DriverFilterValue } from './filter';

export default function Drivers() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const [filter, setFilter] = useState<DriverFilterValue>(DEFAULT_DRIVER_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.recordPerPage);

  const params = useMemo<DriverFilterParams>(
    () => ({
      search: filter.search,
      status: filter.status,
      licenceExpiringSoon: filter.expiringOnly || undefined,
      sortBy: filter.sortBy,
      sortDirection: filter.sortDirection,
      page,
      recordPerPage: pageSize,
    }),
    [filter, page, pageSize]
  );

  const listQuery = useGetAllDrivers(params);
  const deleteMutation = useDeleteDriver();

  const result = listQuery.data?.data?.data;
  const drivers: DriverListItemDto[] = result?.data ?? [];
  const total = result?.totalRecord ?? 0;

  const { showModal: showEditModal, openModal: openEditModal, closeModal: closeEditModal, uniqueId: editId } = useModalShowHide();
  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteId } = useModalShowHide();

  const columns = useDriverColumns(
    (id) => openEditModal(id),
    (id) => openDeleteModal(id)
  );

  const table = useCustomDataTable({
    columns,
    data: drivers,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1))),
    pagination: { pageIndex: page - 1, pageSize },
    sorting: [{ id: filter.sortBy, desc: filter.sortDirection === 'DESC' }],
  });

  const updateFilter = (patch: Partial<DriverFilterValue>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter(DEFAULT_DRIVER_FILTER);
    setPage(1);
  };

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    const response = await deleteMutation.mutateAsync(id);
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Driver removed' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not remove', description: <span>{error}</span> });
    }
    closeDeleteModal(true);
  };

  const isFiltered = filter.search !== '' || filter.status !== null || filter.expiringOnly;

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={ContactRound}
        title="Drivers"
        description={listQuery.isPending ? 'Everyone who can be given a booking' : `${total} ${total === 1 ? 'driver' : 'drivers'} on the fleet`}
        actions={
          <Button type="button" className="h-9 gap-1.5" onClick={() => openEditModal(0)}>
            <Plus className="h-4 w-4" />
            New driver
          </Button>
        }
      />

      <DriverFilter value={filter} onChange={updateFilter} onReset={resetFilter} total={listQuery.isPending ? undefined : total} loading={listQuery.isFetching} />

      {listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load drivers</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
        </Card>
      ) : (
        <Card className={cn('overflow-hidden p-0 md:p-0', listQuery.isFetching && !listQuery.isPending && 'opacity-60 transition-opacity')}>
          <CustomDataTable
            columns={columns}
            table={table}
            isLoading={listQuery.isPending}
            flush
            emptyMessage={
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <ContactRound className="h-6 w-6 text-muted-foreground/40" />
                <span className="text-sm">{isFiltered ? 'No drivers match these filters.' : 'No drivers yet — add one before taking a booking.'}</span>
              </div>
            }
          />
        </Card>
      )}

      {total > pageSize && (
        <Card size="sm">
          <ListPagination page={page} pageSize={pageSize} total={total} loading={listQuery.isFetching} onPageChange={setPage} onPageSizeChange={changePageSize} />
        </Card>
      )}

      {showEditModal && (
        <ManageDriver
          id={Number(editId) || 0}
          isOpen={showEditModal}
          onClose={(refresh) => {
            closeEditModal(refresh);
            if (refresh) listQuery.refetch();
          }}
        />
      )}

      {showDeleteModal && deleteId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={() => handleDelete(+deleteId)}
          heading="Remove driver"
          loading={deleteMutation.isPending}
          bodyText="Remove this driver from the fleet? Past bookings keep their record; the driver can no longer be assigned. A driver with an active trip is refused."
        />
      )}
    </div>
  );
}

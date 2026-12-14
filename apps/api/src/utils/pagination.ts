import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  PaginatedData,
  PaginationParams,
} from '@taxi/shared';
import { FindManyResult, PageQuery } from '../interfaces/common/paginated.interface';

export function toPageQuery(params: PaginationParams = {}): PageQuery {
  const page = Math.max(DEFAULT_PAGE, Number(params.page) || DEFAULT_PAGE);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(params.limit) || DEFAULT_PAGE_SIZE));
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export function toPaginated<TSource, TTarget>(
  result: FindManyResult<TSource>,
  params: PaginationParams,
  map: (item: TSource) => TTarget,
): PaginatedData<TTarget> {
  const { page, limit } = toPageQuery(params);
  return {
    items: result.items.map(map),
    meta: {
      page,
      limit,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / limit)),
    },
  };
}

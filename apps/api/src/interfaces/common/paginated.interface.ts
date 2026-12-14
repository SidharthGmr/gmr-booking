/** Repository-level list result; services turn it into `PaginatedData<T>`. */
export interface FindManyResult<T> {
  items: T[];
  total: number;
}

export interface PageQuery {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

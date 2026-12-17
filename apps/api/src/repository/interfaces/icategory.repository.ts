import { CategoryFilterParams, CategoryResponseDto, ListResponseDto } from "@cms/types";
export interface ICategoryRepository {
  findAll(filters?: CategoryFilterParams, page?: number, limit?: number, sortBy?: string, sortOrder?: 'asc' | 'desc'): Promise<ListResponseDto<CategoryResponseDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<CategoryResponseDto | null>;
  countChildren(id: number): Promise<number>;
  countPosts(id: number): Promise<number>;
  delete(id: number, userId: string): Promise<CategoryResponseDto>;
}

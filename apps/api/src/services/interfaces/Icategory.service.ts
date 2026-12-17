import { CategoryFilterParams, CategoryModel, CategoryResponseDto, ListResponseDto } from "@cms/types";

export interface ICategoryService {
  create(data: CategoryModel, userId: string): Promise<CategoryResponseDto>;
  getAll(filters?: CategoryFilterParams): Promise<ListResponseDto<CategoryResponseDto>>;
  getById(id: number): Promise<CategoryResponseDto>;
  update(id: number, data: CategoryModel, userId: string): Promise<CategoryResponseDto>;
  delete(id: number, userId: string): Promise<CategoryResponseDto>;
}

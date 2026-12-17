import { AxiosResponse } from 'axios';
import { CustomResponse as Response, CategoryModel, CategoryResponseDto, ListResponseDto } from '@cms/types';
import { CategoryFilterParams } from '@cms/types';

export default interface ICategoryService {
    create(model: CategoryModel): Promise<AxiosResponse<Response<CategoryResponseDto>>>;
    getAll(params?: CategoryFilterParams): Promise<AxiosResponse<Response<ListResponseDto<CategoryResponseDto>>>>;
    /** Public-site listing - Published, non-deleted categories only, no login needed. */
    getAllPublic(params?: CategoryFilterParams): Promise<AxiosResponse<Response<ListResponseDto<CategoryResponseDto>>>>;
    getById(id: number | string): Promise<AxiosResponse<Response<CategoryResponseDto>>>;
    update(id: number | string, model: Partial<CategoryModel>): Promise<AxiosResponse<Response<CategoryResponseDto>>>;
    delete(id: number | string): Promise<AxiosResponse<Response<void>>>;
}

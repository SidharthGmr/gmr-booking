import {
  CmsPageAccessDto,
  CmsPageDto,
  CmsPageFilterParams,
  CmsPageListItemDto,
  CmsPageSitemapEntryDto,
  CmsPageUnlockResultDto,
  CreateCmsPageModel,
  ListResponseDto,
  UpdateCmsPageModel,
} from '@cms/types';

export interface ICmsPageService {
  create(model: CreateCmsPageModel, actorUserId?: string): Promise<CmsPageDto>;
  getAll(filters?: CmsPageFilterParams): Promise<ListResponseDto<CmsPageListItemDto>>;
  getById(id: number): Promise<CmsPageDto>;
  update(id: number, model: UpdateCmsPageModel, actorUserId?: string): Promise<CmsPageDto>;
  delete(id: number): Promise<CmsPageDto>;
  getPublicBySlug(slug: string, accessToken?: string): Promise<CmsPageAccessDto>;
  unlock(slug: string, password: string): Promise<CmsPageUnlockResultDto>;
  getSitemapEntries(): Promise<CmsPageSitemapEntryDto[]>;
}

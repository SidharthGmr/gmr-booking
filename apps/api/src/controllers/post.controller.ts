import {
  CreatePostModel,
  CustomResponse,
  ListResponseDto,
  PageStatus,
  PostDto,
  PostFilterParams,
  PostListItemDto,
  PostSitemapEntryDto,
  PublicPostDto,
  UpdatePostModel,
} from '@cms/types';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { MISSING_USER_ID } from '../constants/responses';
import IUnitOfService from '../services/interfaces/iunitof.service';

function parseIntQuery(value: unknown): number | undefined {
  if (value === undefined || value === '') return undefined;
  const parsed = parseInt(value as string, 10);
  return isNaN(parsed) ? undefined : parsed;
}

export class PostController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<PostDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Post.create(req.body as CreatePostModel, userId);
    return res.status(201).json({ success: true, message: 'Post created successfully', data });
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<PostListItemDto>>>> => {
    const filters: PostFilterParams = Object.fromEntries(
      Object.entries({
        status: req.query['status'] as PageStatus | undefined,
        categoryId: parseIntQuery(req.query['categoryId']),
        tag: req.query['tag'] as string | undefined,
        isFeatured: req.query['isFeatured'] !== undefined ? req.query['isFeatured'] === 'true' : undefined,
        search: req.query['search'] as string | undefined,
        includeDeleted: req.query['includeDeleted'] !== undefined ? req.query['includeDeleted'] === 'true' : undefined,
        startDate: req.query['startDate'] ? new Date(req.query['startDate'] as string) : undefined,
        endDate: req.query['endDate'] ? new Date(req.query['endDate'] as string) : undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
        showAllRecords: req.query['showAllRecords'] !== undefined ? req.query['showAllRecords'] === 'true' : undefined,
        sortBy: req.query['sortBy'] as string | undefined,
        sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Post.getAll(filters);
    return res.status(200).json({ success: true, message: 'Posts fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<PostDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Post.getById(id);
    return res.status(200).json({ success: true, message: 'Post fetched successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<PostDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Post.update(id, req.body as UpdatePostModel, userId);
    return res.status(200).json({ success: true, message: 'Post updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<PostDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Post.delete(id, userId);
    return res.status(200).json({ success: true, message: 'Post deleted successfully', data });
  };

  // Public blog index: no token. `status` is deliberately not read from the query here -
  // only Published rows are ever returned.
  getAllPublic = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<PostListItemDto>>>> => {
    const filters: PostFilterParams = Object.fromEntries(
      Object.entries({
        categoryId: parseIntQuery(req.query['categoryId']),
        tag: req.query['tag'] as string | undefined,
        isFeatured: req.query['isFeatured'] !== undefined ? req.query['isFeatured'] === 'true' : undefined,
        search: req.query['search'] as string | undefined,
        page: parseIntQuery(req.query['page']),
        recordPerPage: parseIntQuery(req.query['recordPerPage']),
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.Post.getPublic(filters);
    return res.status(200).json({ success: true, message: 'Posts fetched successfully', data });
  };

  getPublicBySlug = async (req: Request, res: Response): Promise<Response<CustomResponse<PublicPostDto>>> => {
    const slug = (req.params['slug'] as string | undefined)?.trim().toLowerCase();
    if (!slug) return res.status(400).json({ success: false, message: 'Invalid slug' });

    const data = await this.unitOfService.Post.getPublicBySlug(slug);
    return res.status(200).json({ success: true, message: 'Post fetched successfully', data });
  };

  getSitemapEntries = async (_req: Request, res: Response): Promise<Response<CustomResponse<PostSitemapEntryDto[]>>> => {
    const data = await this.unitOfService.Post.getSitemapEntries();
    return res.status(200).json({ success: true, message: 'Sitemap entries fetched successfully', data });
  };
}

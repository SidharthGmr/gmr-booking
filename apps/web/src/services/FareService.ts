import type {
  ApiResponse,
  CreateFareRuleDto,
  FareEstimateDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  IFareRule,
  PaginatedData,
  UpdateFareRuleDto,
} from '@taxi/shared';
import { injectable } from 'inversify';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { cleanParams } from './api-client';
import type IFareService from './interfaces/IFareService';
import type IHttpService from './interfaces/IHttpService';

@injectable()
export default class FareService implements IFareService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  async getActive(): Promise<IFareRule> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<IFareRule>>('/fare-rules/active');
    return data.data;
  }

  async estimate(dto: FareEstimateRequestDto): Promise<FareEstimateDto> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<FareEstimateDto>>('/fare-rules/estimate', dto);
    return data.data;
  }

  async list(params: FareRuleListParams): Promise<PaginatedData<IFareRule>> {
    const { data } = await this.httpService
      .call()
      .get<ApiResponse<PaginatedData<IFareRule>>>('/fare-rules', { params: cleanParams(params) });
    return data.data;
  }

  async create(dto: CreateFareRuleDto): Promise<IFareRule> {
    const { data } = await this.httpService
      .call()
      .post<ApiResponse<IFareRule>>('/fare-rules', dto);
    return data.data;
  }

  async update(id: string, dto: UpdateFareRuleDto): Promise<IFareRule> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFareRule>>(`/fare-rules/${id}`, dto);
    return data.data;
  }

  async activate(id: string): Promise<IFareRule> {
    const { data } = await this.httpService
      .call()
      .patch<ApiResponse<IFareRule>>(`/fare-rules/${id}/activate`);
    return data.data;
  }

  async remove(id: string): Promise<null> {
    const { data } = await this.httpService
      .call()
      .delete<ApiResponse<null>>(`/fare-rules/${id}`);
    return data.data;
  }
}

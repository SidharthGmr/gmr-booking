import {
  CreateFareRuleDto,
  FareEstimateDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  IFareRule,
  PaginatedData,
  UpdateFareRuleDto,
} from '@taxi/shared';

export interface IFareService {
  getActive(): Promise<IFareRule>;
  estimate(dto: FareEstimateRequestDto): Promise<FareEstimateDto>;
  list(params: FareRuleListParams): Promise<PaginatedData<IFareRule>>;
  getById(id: string): Promise<IFareRule>;
  create(dto: CreateFareRuleDto): Promise<IFareRule>;
  update(id: string, dto: UpdateFareRuleDto): Promise<IFareRule>;
  activate(id: string): Promise<IFareRule>;
  remove(id: string): Promise<void>;
}

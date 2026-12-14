import type {
  CreateFareRuleDto,
  FareEstimateDto,
  FareEstimateRequestDto,
  FareRuleListParams,
  IFareRule,
  PaginatedData,
  UpdateFareRuleDto,
} from '@taxi/shared';

export default interface IFareService {
  getActive(): Promise<IFareRule>;
  estimate(dto: FareEstimateRequestDto): Promise<FareEstimateDto>;
  list(params: FareRuleListParams): Promise<PaginatedData<IFareRule>>;
  create(dto: CreateFareRuleDto): Promise<IFareRule>;
  update(id: string, dto: UpdateFareRuleDto): Promise<IFareRule>;
  activate(id: string): Promise<IFareRule>;
  remove(id: string): Promise<null>;
}

import type {
  CreateVehicleDto,
  IVehicle,
  PaginatedData,
  UpdateVehicleDto,
  VehicleListParams,
} from '@taxi/shared';

export default interface IVehicleService {
  listMine(): Promise<IVehicle[]>;
  create(dto: CreateVehicleDto): Promise<IVehicle>;
  update(id: string, dto: UpdateVehicleDto): Promise<IVehicle>;
  activate(id: string): Promise<IVehicle>;
  remove(id: string): Promise<null>;
  list(params: VehicleListParams): Promise<PaginatedData<IVehicle>>;
}

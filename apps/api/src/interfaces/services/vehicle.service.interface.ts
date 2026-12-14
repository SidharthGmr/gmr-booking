import {
  CreateVehicleDto,
  IVehicle,
  PaginatedData,
  UpdateVehicleDto,
  VehicleListParams,
} from '@taxi/shared';
import { AuthUser } from '../common/auth-user.interface';

export interface IVehicleService {
  listMine(userId: string): Promise<IVehicle[]>;
  create(userId: string, dto: CreateVehicleDto): Promise<IVehicle>;
  update(actor: AuthUser, id: string, dto: UpdateVehicleDto): Promise<IVehicle>;
  activate(userId: string, id: string): Promise<IVehicle>;
  remove(actor: AuthUser, id: string): Promise<void>;
  list(params: VehicleListParams): Promise<PaginatedData<IVehicle>>;
}

import { CreateFareRuleModel, FareRuleDto, FareRuleFilterParams, ListResponseDto, UpdateFareRuleModel } from "@cms/types";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import NotFoundError from "../exceptions/not-found-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { IFareRuleService } from "./interfaces/Ifare-rule.service";

/**
 * The admin's price cards.
 *
 * Rules are never edited in place once bookings have been priced from them - a booking
 * copies the numbers it was quoted - so changing a rule only affects what is quoted next.
 * That is the whole reason the fare lines live on `Booking` as well as here.
 */
@injectable()
export class FareRuleService implements IFareRuleService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  async getAll(filters?: FareRuleFilterParams): Promise<ListResponseDto<FareRuleDto>> {
    return this.unitOfWork.FareRule.findAll(filters);
  }

  async getById(id: number): Promise<FareRuleDto> {
    const rule = await this.unitOfWork.FareRule.findById(id);
    if (!rule) throw new NotFoundError('Fare rule not found');
    return rule;
  }

  async getApplicable(vehicleTypeId: number, at?: Date): Promise<FareRuleDto | null> {
    return this.unitOfWork.FareRule.findApplicable(vehicleTypeId, at ?? new Date());
  }

  async create(model: CreateFareRuleModel, actorUserId: string): Promise<FareRuleDto> {
    await this.assertVehicleType(model.vehicleTypeId);

    const created = await this.unitOfWork.FareRule.create(model, actorUserId);

    // A new active rule stands its siblings down. Two live rules for one scope are not
    // ambiguous to the resolver - newest wins - but they are to the person reading the
    // screen, and that is where a pricing mistake comes from.
    if (created.isActive) {
      await this.unitOfWork.FareRule.deactivateSiblings(created.id, created.vehicleTypeId);
    }

    return created;
  }

  async update(id: number, model: UpdateFareRuleModel, _actorUserId: string): Promise<FareRuleDto> {
    const existing = await this.unitOfWork.FareRule.findById(id);
    if (!existing) throw new NotFoundError('Fare rule not found');

    if (model.vehicleTypeId !== undefined) await this.assertVehicleType(model.vehicleTypeId);

    const updated = await this.unitOfWork.FareRule.update(id, model);

    if (updated.isActive) {
      await this.unitOfWork.FareRule.deactivateSiblings(updated.id, updated.vehicleTypeId);
    }

    return updated;
  }

  /**
   * Retiring a rule is a deactivation, not a delete.
   *
   * A hard delete is offered as well because a rule filed by mistake and never used is
   * clutter, not history; one that has priced a booking is harmless to delete too, since
   * the booking holds its own copy of the numbers.
   */
  async setActive(id: number, isActive: boolean, actorUserId: string): Promise<FareRuleDto> {
    return this.update(id, { isActive }, actorUserId);
  }

  async delete(id: number): Promise<FareRuleDto> {
    const existing = await this.unitOfWork.FareRule.findById(id);
    if (!existing) throw new NotFoundError('Fare rule not found');
    return this.unitOfWork.FareRule.delete(id);
  }

  private async assertVehicleType(vehicleTypeId: number | null | undefined): Promise<void> {
    if (vehicleTypeId == null) return;
    const vehicleType = await this.unitOfWork.VehicleType.findById(vehicleTypeId);
    if (!vehicleType) throw new ClientError(`Unknown cab class: ${vehicleTypeId}`);
  }
}

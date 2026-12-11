import {
  CreateVehicleTypeModel,
  ListResponseDto,
  PublicRateCardDto,
  StatusEnum,
  UpdateVehicleTypeModel,
  VehicleTypeDto,
  VehicleTypeFilterParams,
  VehicleTypeListItemDto,
} from "@cms/types";
import { Status } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import ConflictError from "../exceptions/conflict-error";
import NotFoundError from "../exceptions/not-found-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { toVehicleTypeDto, vehicleTypeSelect } from "../repository/vehicle-type.repository";
import { slugify, uniqueSlug } from "../utils/slug.util";
import { IVehicleTypeService } from "./interfaces/Ivehicle-type.service";

@injectable()
export class VehicleTypeService implements IVehicleTypeService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async create(model: CreateVehicleTypeModel, actorUserId: string): Promise<VehicleTypeDto> {
    const slug = await this.resolveSlug(model.slug ?? null, model.name);

    const row = await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.vehicleType.create({
        data: {
          name: model.name,
          slug,
          description: model.description ?? null,
          imageUrl: model.imageUrl ?? null,
          passengerCapacity: model.passengerCapacity ?? 4,
          luggageCapacity: model.luggageCapacity ?? 2,
          baseFare: model.baseFare ?? 0,
          baseKm: model.baseKm ?? 0,
          perKmRate: model.perKmRate ?? 0,
          perMinuteRate: model.perMinuteRate ?? 0,
          minimumFare: model.minimumFare ?? 0,
          waitingChargePerHour: model.waitingChargePerHour ?? 0,
          nightSurchargePercent: model.nightSurchargePercent ?? 0,
          cancellationFee: model.cancellationFee ?? 0,
          status: (model.status ?? StatusEnum.Published) as Status,
          displayOrder: model.displayOrder ?? 0,
          createdById: actorUserId,
        },
        select: vehicleTypeSelect,
      })
    );

    return toVehicleTypeDto(row);
  }

  /**
   * The published rate card for the public site.
   *
   * Reads the same columns a quote is priced from, so the homepage and the booking can never
   * quote different numbers, and asks the fleet whether anyone is actually online for each
   * class - a cab class with no driver on the road is shown, but shown as unavailable rather
   * than silently offered.
   */
  async getPublicRateCard(): Promise<PublicRateCardDto[]> {
    const classes = await this.unitOfWork.VehicleType.findAll({ status: StatusEnum.Published, showAllRecords: true });
    const rows = classes.data ?? [];

    const cards: PublicRateCardDto[] = [];
    for (const row of rows) {
      const full = await this.unitOfWork.VehicleType.findById(row.id);
      if (!full) continue;

      const bookable = await this.unitOfWork.Vehicle.countBookable(full.id);
      cards.push({
        id: full.id,
        name: full.name,
        slug: full.slug,
        description: full.description,
        imageUrl: full.imageUrl,
        passengerCapacity: full.passengerCapacity,
        luggageCapacity: full.luggageCapacity,
        baseFare: full.baseFare,
        baseKm: full.baseKm,
        perKmRate: full.perKmRate,
        minimumFare: full.minimumFare,
        nightSurchargePercent: full.nightSurchargePercent,
        isAvailable: bookable > 0,
      });
    }

    return cards;
  }

  async getAll(filters?: VehicleTypeFilterParams): Promise<ListResponseDto<VehicleTypeListItemDto>> {
    return this.unitOfWork.VehicleType.findAll(filters);
  }

  async getById(id: number): Promise<VehicleTypeDto> {
    const vehicleType = await this.unitOfWork.VehicleType.findById(id);
    if (!vehicleType) throw new NotFoundError('Cab class not found');
    return vehicleType;
  }

  async update(id: number, model: UpdateVehicleTypeModel, actorUserId: string): Promise<VehicleTypeDto> {
    const existing = await this.unitOfWork.VehicleType.findById(id);
    if (!existing) throw new NotFoundError('Cab class not found');

    // Renaming the class never moves its slug on its own: the slug is only recomputed when
    // the caller deliberately edits it.
    const slug =
      model.slug !== undefined && model.slug !== null && slugify(model.slug) !== existing.slug
        ? await this.resolveSlug(model.slug, model.name ?? existing.name, id)
        : undefined;

    const row = await this.unitOfWork.transaction((transactionClient) =>
      transactionClient.vehicleType.update({
        where: { id },
        // Spread only what was sent: the same schema serves POST and PUT, so an omitted key
        // here would otherwise blank the column.
        data: {
          ...(model.name !== undefined && { name: model.name }),
          ...(slug !== undefined && { slug }),
          ...(model.description !== undefined && { description: model.description }),
          ...(model.imageUrl !== undefined && { imageUrl: model.imageUrl }),
          ...(model.passengerCapacity !== undefined && { passengerCapacity: model.passengerCapacity }),
          ...(model.luggageCapacity !== undefined && { luggageCapacity: model.luggageCapacity }),
          ...(model.baseFare !== undefined && { baseFare: model.baseFare }),
          ...(model.baseKm !== undefined && { baseKm: model.baseKm }),
          ...(model.perKmRate !== undefined && { perKmRate: model.perKmRate }),
          ...(model.perMinuteRate !== undefined && { perMinuteRate: model.perMinuteRate }),
          ...(model.minimumFare !== undefined && { minimumFare: model.minimumFare }),
          ...(model.waitingChargePerHour !== undefined && { waitingChargePerHour: model.waitingChargePerHour }),
          ...(model.nightSurchargePercent !== undefined && { nightSurchargePercent: model.nightSurchargePercent }),
          ...(model.cancellationFee !== undefined && { cancellationFee: model.cancellationFee }),
          ...(model.status !== undefined && { status: model.status as Status }),
          ...(model.displayOrder !== undefined && { displayOrder: model.displayOrder }),
          updatedById: actorUserId,
        },
        select: vehicleTypeSelect,
      })
    );

    return toVehicleTypeDto(row);
  }

  /**
   * Soft delete. Because that is an UPDATE, `onDelete: Restrict` on the booking and vehicle
   * relations never fires, so the "still in use" checks have to be explicit - the same
   * reason `CategoryService.delete` does it by hand.
   */
  async delete(id: number, actorUserId: string): Promise<VehicleTypeDto> {
    const existing = await this.unitOfWork.VehicleType.findById(id);
    if (!existing) throw new NotFoundError('Cab class not found');

    const [bookings, vehicles] = await Promise.all([
      this.unitOfWork.VehicleType.countBookings(id),
      this.unitOfWork.VehicleType.countVehicles(id),
    ]);

    if (bookings > 0) {
      throw new ConflictError(`"${existing.name}" is used by ${bookings} booking${bookings === 1 ? '' : 's'} and cannot be deleted. Set it to Draft instead to take it off the booking form.`);
    }

    if (vehicles > 0) {
      throw new ConflictError(`${vehicles} cab${vehicles === 1 ? ' is' : 's are'} filed under "${existing.name}". Move or remove them first.`);
    }

    return this.unitOfWork.VehicleType.delete(id, actorUserId);
  }

  /** A clash suffixes rather than fails: two "Sedan" classes is a naming choice, not an error. */
  private async resolveSlug(requested: string | null, name: string, exceptId?: number): Promise<string> {
    const base = slugify(requested || name);
    if (!base) throw new ClientError('Could not build a URL key from this name - enter a slug manually');
    return uniqueSlug(base, (candidate) => this.unitOfWork.VehicleType.slugExists(candidate, exceptId));
  }
}

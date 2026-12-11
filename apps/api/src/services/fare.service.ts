import {
  FareEstimateDto,
  FareEstimateModel,
  FareEstimateOptionDto,
  FareQuoteDto,
  FareRuleDto,
  FareRuleSourceDto,
  StatusEnum,
  VehicleTypeDto,
} from "@cms/types";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import ClientError from "../exceptions/client-error";
import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { toMoney } from "../utils/decimal.util";
import { Coordinates, estimateTripDistance, isValidCoordinate } from "../utils/geo.util";
import { IFareService, PricedTrip } from "./interfaces/Ifare.service";

/** A pickup at or after 23:00, or before 05:00, counts as a night run. */
const NIGHT_STARTS_AT_HOUR = 23;
const NIGHT_ENDS_AT_HOUR = 5;

const isNightPickup = (pickupAt: Date): boolean => {
  const hour = pickupAt.getHours();
  return hour >= NIGHT_STARTS_AT_HOUR || hour < NIGHT_ENDS_AT_HOUR;
};

/**
 * The numbers a trip is priced from, whatever supplied them.
 *
 * Flattening a `FareRule` and a `VehicleType` onto one shape is what lets `priceTrip` stay
 * a single arithmetic function with no idea where its rates came from.
 */
interface PriceCard {
  baseFare: number;
  baseKm: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumFare: number;
  nightSurchargePercent: number;
}

const cardFromRule = (rule: FareRuleDto): PriceCard => ({
  baseFare: rule.baseFare,
  baseKm: rule.baseKm,
  perKmRate: rule.perKmRate,
  perMinuteRate: rule.perMinuteRate,
  minimumFare: rule.minimumFare,
  nightSurchargePercent: rule.nightSurchargePercent,
});

const cardFromVehicleType = (vehicleType: VehicleTypeDto): PriceCard => ({
  baseFare: vehicleType.baseFare,
  baseKm: vehicleType.baseKm,
  perKmRate: vehicleType.perKmRate,
  perMinuteRate: vehicleType.perMinuteRate,
  minimumFare: vehicleType.minimumFare,
  nightSurchargePercent: vehicleType.nightSurchargePercent,
});

/**
 * The one place a fare is worked out.
 *
 * Every quote, every booking and every admin override goes through `priceTrip`, so the
 * price card the customer was shown and the price card the booking is written with cannot
 * be two different pieces of arithmetic.
 */
@injectable()
export class FareService implements IFareService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  /**
   * Which price card governs a cab class at a moment, and where it came from.
   *
   * An active `FareRule` for the class wins, then an active global rule, and finally the
   * cab class's own columns - which is what the back office has always edited, so an
   * install with no rules at all still prices correctly.
   */
  async resolvePriceCard(vehicleTypeId: number, at: Date): Promise<{ card: PriceCard; applied: FareRuleSourceDto; vehicleType: VehicleTypeDto }> {
    const vehicleType = await this.unitOfWork.VehicleType.findById(vehicleTypeId);
    if (!vehicleType) throw new ClientError(`Unknown cab class: ${vehicleTypeId}`);

    const rule = await this.unitOfWork.FareRule.findApplicable(vehicleTypeId, at);

    if (rule) {
      return {
        card: cardFromRule(rule),
        applied: {
          fareRuleId: rule.id,
          source: rule.vehicleTypeId == null ? 'GLOBAL_RULE' : 'VEHICLE_TYPE_RULE',
          name: rule.name,
        },
        vehicleType,
      };
    }

    return {
      card: cardFromVehicleType(vehicleType),
      applied: { fareRuleId: null, source: 'VEHICLE_TYPE_CARD', name: `${vehicleType.name} price card` },
      vehicleType,
    };
  }

  /**
   * Prices a trip from a card.
   *
   * The base fare covers the first `baseKm`, so only the distance beyond it is charged per
   * kilometre. A night pickup adds its percentage of the running subtotal. The minimum fare
   * is a floor applied last, so a very short hop still earns the class's minimum rather
   * than a fraction of it.
   */
  priceTrip(card: PriceCard, distanceKm: number, durationMinutes: number | null, pickupAt: Date): PricedTrip {
    const chargeableKm = Math.max(0, distanceKm - card.baseKm);
    const distanceFare = toMoney(chargeableKm * card.perKmRate + (durationMinutes ?? 0) * card.perMinuteRate);

    const subtotal = card.baseFare + distanceFare;
    const nightSurcharge = isNightPickup(pickupAt) ? toMoney((subtotal * card.nightSurchargePercent) / 100) : 0;

    const beforeMinimum = subtotal + nightSurcharge;
    const minimumFareApplied = beforeMinimum < card.minimumFare;

    return {
      baseFare: toMoney(card.baseFare),
      distanceFare,
      nightSurcharge,
      taxAmount: 0,
      totalFare: toMoney(minimumFareApplied ? card.minimumFare : beforeMinimum),
      minimumFareApplied,
    };
  }

  async quote(vehicleTypeId: number, distanceKm: number, durationMinutes: number | null, pickupAt: Date): Promise<FareQuoteDto> {
    const { card, applied } = await this.resolvePriceCard(vehicleTypeId, pickupAt);
    const priced = this.priceTrip(card, distanceKm, durationMinutes, pickupAt);

    return {
      vehicleTypeId,
      estimatedDistanceKm: distanceKm,
      estimatedDurationMinutes: durationMinutes,
      ...priced,
      appliedRule: applied,
    };
  }

  /**
   * Prices every published cab class for one pair of coordinates.
   *
   * Nothing is written. The customer picks from these, and the booking is priced again from
   * the same code when it is created - a quote is never an input the server trusts.
   */
  async estimate(model: FareEstimateModel): Promise<FareEstimateDto> {
    const pickup: Coordinates = { latitude: model.pickupLatitude, longitude: model.pickupLongitude };
    const drop: Coordinates = { latitude: model.dropLatitude, longitude: model.dropLongitude };

    if (!isValidCoordinate(pickup)) throw new ClientError('The pickup coordinates are not a real location');
    if (!isValidCoordinate(drop)) throw new ClientError('The destination coordinates are not a real location');

    const distance = estimateTripDistance(pickup, drop);
    if (distance.distanceKm <= 0) throw new ClientError('Pickup and destination are the same place');

    const pickupAt = model.pickupAt ? new Date(model.pickupAt) : new Date();
    if (isNaN(pickupAt.getTime())) throw new ClientError('Pickup time is not a valid date and time');

    const classes = await this.unitOfWork.VehicleType.findAll({ status: StatusEnum.Published, showAllRecords: true });
    const published = classes.data ?? [];
    const wanted = model.vehicleTypeId != null ? published.filter((item) => item.id === model.vehicleTypeId) : published;

    if (wanted.length === 0) {
      throw new ClientError(model.vehicleTypeId != null ? 'That cab class is not available' : 'No cab classes are available to book');
    }

    // Quoted one after another rather than in parallel: the list is four or five rows, and
    // a burst of connections to a remote database costs more than the loop saves.
    const options: FareEstimateOptionDto[] = [];
    for (const item of wanted) {
      const quote = await this.quote(item.id, distance.distanceKm, distance.durationMinutes, pickupAt);
      const available = await this.unitOfWork.Vehicle.countBookable(item.id);
      options.push({
        ...quote,
        vehicleTypeName: item.name,
        vehicleTypeSlug: item.slug,
        imageUrl: item.imageUrl,
        passengerCapacity: item.passengerCapacity,
        luggageCapacity: item.luggageCapacity,
        isAvailable: available > 0,
      });
    }

    return {
      estimatedDistanceKm: distance.distanceKm,
      estimatedDurationMinutes: distance.durationMinutes,
      distanceSource: distance.source,
      pickupAt,
      options: options.sort((a, b) => a.totalFare - b.totalFare),
    };
  }
}

import { ListResponseDto, PaymentDto, PaymentFilterParams, PaymentListItemDto, PaymentSummaryDto } from "@cms/types";
import { PaymentMode, PaymentStatus, Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { toNumber } from "../utils/decimal.util";
import { paymentSelect, toPaymentDto } from "./booking.repository";
import { IPaymentRepository } from "./interfaces/ipayment.repository";

const SORTABLE_COLUMNS = new Set(['amount', 'status', 'collectedAt', 'createdAt', 'updatedAt', 'id']);

/** The list row carries the booking's own details, so the table needs no second query. */
const listSelect = {
  ...paymentSelect,
  booking: {
    select: { bookingNumber: true, customerName: true, customerPhone: true, pickupAt: true, driver: { select: { name: true } } },
  },
} satisfies Prisma.PaymentSelect;

type PaymentListRow = Prisma.PaymentGetPayload<{ select: typeof listSelect }>;

const toListItem = (row: PaymentListRow): PaymentListItemDto => ({
  ...toPaymentDto(row),
  customerName: row.booking.customerName,
  customerPhone: row.booking.customerPhone,
  driverName: row.booking.driver?.name ?? null,
  pickupAt: row.booking.pickupAt,
});

export class PaymentRepository implements IPaymentRepository {
  private buildWhere(filters?: PaymentFilterParams): Prisma.PaymentWhereInput {
    // Every condition on the booking is collected here and assigned once at the end.
    // Assigning `where.booking` more than once silently drops whatever was set before,
    // which is how a scope like customerId would go missing and widen the result set.
    const booking: Prisma.BookingWhereInput = { deletedAt: null };
    const where: Prisma.PaymentWhereInput = { booking };
    if (!filters) return where;

    if (filters.status) where.status = filters.status as PaymentStatus;
    if (filters.paymentMethod) where.paymentMethod = filters.paymentMethod as PaymentMode;
    if (filters.driverId != null) booking.driverId = filters.driverId;
    if (filters.customerId) booking.customerId = filters.customerId;

    if (filters.collectedFrom != null || filters.collectedTo != null) {
      where.collectedAt = {
        ...(filters.collectedFrom != null && { gte: new Date(filters.collectedFrom) }),
        ...(filters.collectedTo != null && { lte: new Date(filters.collectedTo) }),
      };
    }

    if (filters.search) {
      const match = { contains: filters.search, mode: 'insensitive' as const };
      booking.OR = [{ bookingNumber: match }, { customerName: match }, { customerPhone: match }];
    }

    return where;
  }

  async findAll(filters?: PaymentFilterParams): Promise<ListResponseDto<PaymentListItemDto>> {
    const where = this.buildWhere(filters);
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
    const showAll = filters?.showAllRecords === true;

    const sortBy = filters?.sortBy ?? '';
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [rows, totalRecord] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: [{ [column]: direction }, { id: 'desc' }],
        ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
        select: listSelect,
      }),
      prisma.payment.count({ where }),
    ]);

    return { totalRecord, data: rows.map(toListItem) };
  }

  async findByBookingId(bookingId: number): Promise<PaymentDto | null> {
    const row = await prisma.payment.findUnique({ where: { bookingId }, select: paymentSelect });
    return row ? toPaymentDto(row) : null;
  }

  /**
   * Reads the ledger row for a booking, creating it if the booking predates payments.
   *
   * Lazily rather than retrospectively backfilled: a booking raised before this table
   * existed has no row, and every caller would otherwise have to cope with null.
   */
  async ensureForBooking(bookingId: number, amount: number, paymentMethod: PaymentMode): Promise<PaymentDto> {
    const row = await prisma.payment.upsert({
      where: { bookingId },
      create: { bookingId, amount, paymentMethod },
      update: {},
      select: paymentSelect,
    });
    return toPaymentDto(row);
  }

  async getSummary(filters?: PaymentFilterParams): Promise<PaymentSummaryDto> {
    const where = this.buildWhere(filters);

    const [collected, outstanding, paidCount, unpaidCount] = await Promise.all([
      prisma.payment.aggregate({ where: { ...where, status: PaymentStatus.PAID }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { ...where, status: { not: PaymentStatus.PAID } }, _sum: { amount: true } }),
      prisma.payment.count({ where: { ...where, status: PaymentStatus.PAID } }),
      prisma.payment.count({ where: { ...where, status: { not: PaymentStatus.PAID } } }),
    ]);

    return {
      totalCollected: toNumber(collected._sum.amount),
      totalOutstanding: toNumber(outstanding._sum.amount),
      paidCount,
      unpaidCount,
    };
  }

  /** What a driver has actually been handed, across every ride of theirs that was paid. */
  async collectedForDriver(driverId: number): Promise<number> {
    const result = await prisma.payment.aggregate({
      where: { status: PaymentStatus.PAID, booking: { driverId, deletedAt: null } },
      _sum: { amount: true },
    });
    return toNumber(result._sum.amount);
  }
}

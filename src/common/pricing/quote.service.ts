import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, type Transaction } from 'sequelize';
import {
  Category,
  Customer,
  Flight,
  Invoice,
  InvoiceLine,
  Payment,
  PriceList,
  PriceListItem,
  PriceListVersion,
  Shipment,
  ShipmentItem,
  Tenant,
  TicketLeg,
} from '../../database/models/index.js';
import { lineAmount } from '../money/money.js';
import { matchPrice, type Route } from './match-price.js';
import type { QuoteLine, QuoteView } from './quote.types.js';

export const today = () => new Date().toISOString().slice(0, 10);

/**
 * Prices one shipment: from its invoice once frozen, otherwise live from the applicable lists and
 * whatever was entered by hand. Callers check that the reader may see this shipment.
 */
@Injectable()
export class QuoteService {
  constructor(
    @InjectModel(Customer) private readonly customers: typeof Customer,
    @InjectModel(Invoice) private readonly invoices: typeof Invoice,
    @InjectModel(InvoiceLine) private readonly invoiceLines: typeof InvoiceLine,
    @InjectModel(Payment) private readonly payments: typeof Payment,
    @InjectModel(PriceList) private readonly lists: typeof PriceList,
    @InjectModel(PriceListVersion) private readonly versions: typeof PriceListVersion,
    @InjectModel(PriceListItem) private readonly prices: typeof PriceListItem,
    @InjectModel(ShipmentItem) private readonly items: typeof ShipmentItem,
    @InjectModel(TicketLeg) private readonly legs: typeof TicketLeg,
    @InjectModel(Tenant) private readonly tenants: typeof Tenant,
  ) {}

  liveInvoice(shipmentId: string, tx: Transaction): Promise<Invoice | null> {
    return this.invoices.findOne({ where: { shipmentId, voidedAt: null }, transaction: tx });
  }

  async quote(shipment: Shipment, tx: Transaction): Promise<QuoteView> {
    const invoice = await this.liveInvoice(shipment.id, tx);
    return invoice ? this.frozen(shipment, invoice, tx) : this.live(shipment, tx);
  }

  /** Sum of what live payments settle on an invoice. */
  async paidOn(invoiceId: string, tx: Transaction): Promise<number> {
    const sum = await this.payments.sum('invoiceAmount', {
      where: { invoiceId, voidedAt: null },
      transaction: tx,
    });
    return Number(sum ?? 0);
  }

  private async frozen(shipment: Shipment, invoice: Invoice, tx: Transaction): Promise<QuoteView> {
    const rows = await this.invoiceLines.findAll({
      where: { invoiceId: invoice.id },
      order: [['position', 'ASC']],
      transaction: tx,
    });
    const total = Number(invoice.total);
    const paid = await this.paidOn(invoice.id, tx);
    return {
      currency: invoice.currency,
      locked: true,
      invoiceNumber: invoice.number,
      lines: rows
        .filter((r) => r.kind === 'item')
        .map((r) => ({
          categoryId: null,
          categoryName: r.label,
          description: r.description,
          quantity: r.quantity!,
          weightKg: Number(r.weightKg),
          unit: r.unit,
          unitAmount: r.unitAmount === null ? null : Number(r.unitAmount),
          amount: Number(r.amount),
          manual: false,
        })),
      adjustments: rows
        .filter((r) => r.kind === 'adjustment')
        .map((r) => ({ label: r.label, amount: Number(r.amount) })),
      total,
      paid,
      balance: total - paid,
      paymentStatus: shipment.paymentStatus,
    };
  }

  private async live(shipment: Shipment, tx: Transaction): Promise<QuoteView> {
    const items = await this.items.findAll({
      where: { shipmentId: shipment.id },
      include: [Category],
      order: [['position', 'ASC']],
      transaction: tx,
    });
    const manual = shipment.manualPricing;
    const lists = await this.applicableLists(shipment, tx);
    const currency =
      manual?.currency ??
      lists[0]?.currency ??
      (await this.tenants.findByPk(shipment.tenantId, { transaction: tx }))!.baseCurrency;
    const books = await this.currentPrices(
      lists.filter((l) => l.currency === currency),
      tx,
    );
    const route = await this.routeOf(shipment.ticketLegId, tx);

    const lines: QuoteLine[] = items.map((i) => {
      const override = manual?.overrides.find((o) => o.categoryId === i.categoryId);
      const price = override ?? matchPrice(books, i.categoryId, route);
      const unitAmount = price ? Number(price.amount) : null;
      return {
        categoryId: i.categoryId,
        categoryName: i.category.name,
        description: i.description,
        quantity: i.quantity,
        weightKg: Number(i.weightKg),
        unit: price?.unit ?? null,
        unitAmount,
        amount: price ? lineAmount(price.unit, unitAmount!, i.quantity, i.weightKg) : null,
        manual: !!override,
      };
    });
    const adjustments = manual?.adjustments ?? [];
    const complete = lines.every((l) => l.amount !== null);
    const total = complete
      ? [...lines.map((l) => l.amount!), ...adjustments.map((a) => a.amount)].reduce(
          (sum, n) => sum + n,
          0,
        )
      : null;
    return {
      currency,
      locked: false,
      invoiceNumber: null,
      lines,
      adjustments,
      total,
      paid: 0,
      balance: total,
      paymentStatus: shipment.paymentStatus,
    };
  }

  /** The customer's own list first, then the company's default. */
  private async applicableLists(shipment: Shipment, tx: Transaction): Promise<PriceList[]> {
    const customer = await this.customers.findByPk(shipment.customerId, { transaction: tx });
    const rows = await this.lists.findAll({
      where: {
        tenantId: shipment.tenantId,
        archivedAt: null,
        [Op.or]: [
          { isDefault: true },
          ...(customer?.priceListId ? [{ id: customer.priceListId }] : []),
        ],
      },
      transaction: tx,
    });
    const own = rows.find((l) => l.id === customer?.priceListId);
    const fallback = rows.find((l) => l.isDefault && l.id !== own?.id);
    return [own, fallback].filter((l) => l !== undefined);
  }

  /** The items of each list's version in force today, in the order the lists were given. */
  private async currentPrices(lists: PriceList[], tx: Transaction): Promise<PriceListItem[][]> {
    const books: PriceListItem[][] = [];
    for (const list of lists) {
      const version = await this.versions.findOne({
        where: { priceListId: list.id, effectiveFrom: { [Op.lte]: today() } },
        order: [
          ['effectiveFrom', 'DESC'],
          ['createdAt', 'DESC'],
        ],
        transaction: tx,
      });
      if (version)
        books.push(
          await this.prices.findAll({ where: { versionId: version.id }, transaction: tx }),
        );
    }
    return books;
  }

  private async routeOf(ticketLegId: string, tx: Transaction): Promise<Route> {
    const leg = await this.legs.findByPk(ticketLegId, { include: [Flight], transaction: tx });
    return {
      origin: leg!.flight.originCountry,
      destination: leg!.flight.destinationCountry,
    };
  }
}

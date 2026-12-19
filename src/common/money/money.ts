import type { ConfirmedRate, PriceUnit } from '../../database/models/index.js';

/** Rates are stored with eight decimals; integer arithmetic keeps conversions exact. */
const RATE_SCALE = 100_000_000n;

/** Minor units per major unit. Currencies differ (EGP 2, KWD 3), so ask Intl. */
export function minorFactor(currency: string): number {
  const format = new Intl.NumberFormat('en', { style: 'currency', currency });
  return 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2);
}

const divideRounded = (numerator: bigint, denominator: bigint): bigint =>
  (numerator * 2n + denominator) / (denominator * 2n);

/**
 * Converts minor units using the rate the person confirmed for this pair, in either direction.
 * Returns null when a conversion is needed and none was confirmed.
 */
export function convert(
  amount: number,
  from: string,
  to: string,
  rates: readonly ConfirmedRate[],
): number | null {
  if (from === to) return amount;
  const direct = rates.find((r) => r.from === from && r.to === to);
  const inverse = rates.find((r) => r.from === to && r.to === from);
  const quote = direct ?? inverse;
  if (!quote) return null;
  const rate = BigInt(Math.round(quote.rate * Number(RATE_SCALE)));
  const source = BigInt(amount) * BigInt(minorFactor(to));
  const factor = BigInt(minorFactor(from));
  return Number(
    direct
      ? divideRounded(source * rate, factor * RATE_SCALE)
      : divideRounded(source * RATE_SCALE, factor * rate),
  );
}

/** A line's price: per kg of its weight, or per unit of its quantity. */
export function lineAmount(
  unit: PriceUnit,
  unitAmount: number,
  quantity: number,
  weightKg: string | number,
): number {
  if (unit === 'unit') return unitAmount * quantity;
  return Math.round((unitAmount * Math.round(Number(weightKg) * 100)) / 100);
}

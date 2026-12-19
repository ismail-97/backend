export const PRICE_UNITS = ['kg', 'unit'] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number];

/** Prices and discounts or fees entered by hand on one shipment, in minor units of `currency`. */
export interface ManualPricing {
  currency: string;
  overrides: { categoryId: string; unit: PriceUnit; amount: number }[];
  /** A negative amount is a discount. */
  adjustments: { label: string; amount: number }[];
}

/** As confirmed by a person: one `from` is `rate` of `to`. */
export interface ConfirmedRate {
  from: string;
  to: string;
  rate: number;
}

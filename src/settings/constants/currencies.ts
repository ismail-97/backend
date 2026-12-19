/** Currencies a company can report in. Add more here; the database only requires three capital letters. */
export const CURRENCIES = ['EGP', 'TRY', 'USD', 'EUR', 'GBP', 'SAR', 'AED', 'KWD', 'QAR'] as const;
export type Currency = (typeof CURRENCIES)[number];

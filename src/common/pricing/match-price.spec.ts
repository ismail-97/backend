import { matchPrice, type Price } from './match-price.js';

const price = (categoryId: string | null, route: [string, string] | null, amount: number) =>
  ({
    categoryId,
    originCountry: route?.[0] ?? null,
    destinationCountry: route?.[1] ?? null,
    unit: 'kg',
    amount,
  }) satisfies Price;

const route = { origin: 'TR', destination: 'EG' };
const book = [
  price(null, null, 1),
  price(null, ['TR', 'EG'], 2),
  price('shoes', null, 3),
  price('shoes', ['TR', 'EG'], 4),
  price('food', ['EG', 'TR'], 5),
];

describe('matchPrice', () => {
  it('prefers the category on this route', () => {
    expect(matchPrice([book], 'shoes', route)?.amount).toBe(4);
  });

  it('falls back to the catch-all on this route', () => {
    expect(matchPrice([book], 'food', route)?.amount).toBe(2);
  });

  it('takes the first list that has anything', () => {
    const own = [price('shoes', null, 9)];
    expect(matchPrice([own, book], 'shoes', route)?.amount).toBe(9);
    expect(matchPrice([own, book], 'food', route)?.amount).toBe(2);
  });

  it('finds nothing for another route and no catch-all', () => {
    expect(matchPrice([[price('food', ['EG', 'TR'], 5)]], 'food', route)).toBeUndefined();
  });
});

import { convert, lineAmount } from './money.js';

const usdEgp = [{ from: 'USD', to: 'EGP', rate: 48.5 }];

describe('money', () => {
  it('needs no rate within one currency', () => {
    expect(convert(1234, 'EGP', 'EGP', [])).toBe(1234);
  });

  it('uses a confirmed rate in either direction', () => {
    expect(convert(10_000, 'USD', 'EGP', usdEgp)).toBe(485_000);
    expect(convert(485_000, 'EGP', 'USD', usdEgp)).toBe(10_000);
  });

  it('respects currencies with three decimals', () => {
    // 1.000 KWD at 3.25 is 3.25 USD.
    expect(convert(1000, 'KWD', 'USD', [{ from: 'KWD', to: 'USD', rate: 3.25 }])).toBe(325);
  });

  it('refuses a pair nobody confirmed', () => {
    expect(convert(100, 'TRY', 'EGP', usdEgp)).toBeNull();
  });

  it('rounds half up', () => {
    expect(convert(1, 'USD', 'EGP', [{ from: 'USD', to: 'EGP', rate: 0.5 }])).toBe(1);
  });

  it('prices a line by weight or by quantity', () => {
    expect(lineAmount('kg', 500, 3, '12.55')).toBe(6275);
    expect(lineAmount('unit', 500, 3, '12.55')).toBe(1500);
  });
});

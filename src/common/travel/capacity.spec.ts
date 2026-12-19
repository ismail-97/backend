import { describe, expect, it } from 'vitest';
import { capacityOf } from './capacity.js';

const bag = (piecesTotal: number, piecesMine: number, max: string, empty: string) => ({
  piecesTotal,
  piecesMine,
  maxWeightKg: max,
  emptyWeightKg: empty,
});

describe('capacityOf', () => {
  it('is zero without baggage', () => {
    expect(capacityOf([])).toEqual({ piecesTotal: 0, piecesMine: 0, capacityKg: 0 });
  });

  it('counts only our pieces, net of the empty bag', () => {
    expect(capacityOf([bag(2, 1, '23.00', '4.50'), bag(1, 1, '8.00', '2.20')])).toEqual({
      piecesTotal: 3,
      piecesMine: 2,
      capacityKg: 24.3,
    });
  });
});

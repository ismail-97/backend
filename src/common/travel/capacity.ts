export interface Allowance {
  piecesTotal: number;
  piecesMine: number;
  maxWeightKg: string | number;
  emptyWeightKg: string | number;
}

export interface Capacity {
  piecesTotal: number;
  piecesMine: number;
  /** Cargo weight that fits in our pieces: each may hold its max minus the empty bag. */
  capacityKg: number;
}

export function capacityOf(rows: readonly Allowance[]): Capacity {
  let piecesTotal = 0;
  let piecesMine = 0;
  let grams = 0; // integer arithmetic: weights have two decimals
  for (const r of rows) {
    piecesTotal += r.piecesTotal;
    piecesMine += r.piecesMine;
    grams += r.piecesMine * Math.round((Number(r.maxWeightKg) - Number(r.emptyWeightKg)) * 1000);
  }
  return { piecesTotal, piecesMine, capacityKg: grams / 1000 };
}

/** Adds weights with two decimals without floating-point drift. */
export function sumKg(weights: readonly (string | number)[]): number {
  return weights.reduce<number>((grams, w) => grams + Math.round(Number(w) * 1000), 0) / 1000;
}

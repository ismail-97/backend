export interface BaggageView {
  id: string;
  baggageTypeId: string;
  name: string;
  piecesTotal: number;
  piecesMine: number;
  maxWeightKg: number;
  emptyWeightKg: number;
}

export interface LegView {
  id: string;
  flight: {
    id: string;
    airlineName: string;
    flightNumber: string;
    originCity: string;
    destinationCity: string;
    departsAt: string;
    arrivesAt: string;
    archived: boolean;
  };
  capacityKg: number;
  /** Weight of the live shipments riding this leg. */
  loadKg: number;
  baggage: BaggageView[];
}

export interface TicketView {
  id: string;
  traveler: { id: string; name: string };
  bookingRef: string | null;
  notes: string | null;
  /** The three money fields are absent for roles without `viewMoney`. */
  costAmount?: number | null;
  costCurrency?: string | null;
  paidShareAmount?: number | null;
  /** In departure order. */
  legs: LegView[];
  archivedAt: Date | null;
}

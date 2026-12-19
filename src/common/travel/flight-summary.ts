import type { Flight } from '../../database/models/index.js';
import { formatLocalTime } from './local-time.js';

/** What anyone who may see a flight at all is told about it, customers included. */
export interface FlightSummary {
  id: string;
  airlineName: string;
  flightNumber: string;
  originCountry: string;
  originCity: string;
  originAirport: string | null;
  destinationCountry: string;
  destinationCity: string;
  destinationAirport: string | null;
  departsAt: string;
  arrivesAt: string;
}

/** `flight.airline` must be loaded. */
export function toFlightSummary(flight: Flight): FlightSummary {
  return {
    id: flight.id,
    airlineName: flight.airline.name,
    flightNumber: flight.flightNumber,
    originCountry: flight.originCountry,
    originCity: flight.originCity,
    originAirport: flight.originAirport,
    destinationCountry: flight.destinationCountry,
    destinationCity: flight.destinationCity,
    destinationAirport: flight.destinationAirport,
    departsAt: formatLocalTime(flight.departsAt),
    arrivesAt: formatLocalTime(flight.arrivesAt),
  };
}

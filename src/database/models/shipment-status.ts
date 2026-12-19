export const SHIPMENT_STATUSES = [
  'drafted',
  'prepared',
  'on_way',
  'arrived',
  'ready_to_deliver',
  'delivered',
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

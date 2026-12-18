# Domain: cargo carried in travelers' baggage

A tenant books flight tickets for travelers between any two countries and ships customers' goods (clothes, shoes, food, cosmetics, paper) in the baggage allowance. Cargo only, not generic.

## Entities (all tenant-scoped with RLS)
- Reference: `countries` (global), `categories`, `airlines`, `baggage_types` (big, medium, cabin, backpack).
- People: `customers` (optional own price list), `travelers` (not app users).
- Travel: `flights`, `tickets` (one-way = 1 leg, round-trip = 2), `ticket_legs`, `ticket_leg_baggage`.
- Shipments: `shipments` (one customer, exactly one ticket leg, never split), `shipment_items`, `shipment_status_history`.
- Money: `price_lists` / `price_list_versions` / `price_list_items`, `invoices`, `invoice_lines`, `payments`, `costs`, `exchange_rates`.
- Collaboration: `attachments`, `shipment_messages`, `shipment_read_state`.

## Rules
- **Allowance** is in pieces per leg and bag type: `pieces_total`, `pieces_mine`, `max_weight_kg`, `empty_weight_kg` (empty weight entered per leg). Leg capacity kg = sum(`pieces_mine` x (max - empty)). Overbooking warns, never blocks.
- **Ticket agreement**: `paid_share` of ticket cost plus `pieces_mine` per leg.
- **Status**: drafted, prepared, on way, arrived, ready to deliver, delivered. Any transition allowed (including backwards); every change recorded with user and time. Separate `payment_status`: unpaid, partial, paid (derived from payments).
- **Pricing**: per kg or per unit, optionally route-specific. Customer list overrides the tenant default. Versions are immutable with an effective date. Price is resolved and frozen into `invoice_lines` at the first payment; items and weights lock then. Later list changes never alter invoices.
- **Currency**: tenant `base_currency` (default EGP, changeable). Rates are entered by the user only. A conversion always needs an explicit user-confirmed rate; the API rejects a conversion with no rate. Money rows store original amount and currency, the confirmed rate, base currency and base amount.
- **Profit** per ticket = shipment revenue on its legs - own share of ticket cost - linked costs. Visible to owner/admin only.
- **Chat** is internal only. Realtime via Socket.IO (WebSocket): token in the `auth` payload, rooms `tenant:{id}` and `shipment:{id}`, typing indicators (ephemeral), read receipts via `shipment_read_state`. Writes go through REST; events are emitted after commit.
- **Files**: S3-compatible API (MinIO in dev, S3 or R2 in prod), private bucket, presigned URLs, keys prefixed with `tenant_id`.

## Build order
1. Invitations, tenant settings. 2. Master data. 3. Flights, tickets, legs, capacity. 4. Shipments. 5. Exchange rates, pricing, invoices, payments. 6. Attachments, messages, realtime. 7. Costs and profit reports. Frontend follows each backend slice.

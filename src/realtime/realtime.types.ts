/** What one instance tells the others. Delivered to every instance, including the sender. */
export type RealtimeMessage =
  | { kind: 'event'; tenantId: string; shipmentId?: string; name: string; data: unknown }
  | { kind: 'revoke'; sessionId?: string; userId?: string; tenantId?: string };

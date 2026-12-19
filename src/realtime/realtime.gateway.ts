import { OnApplicationShutdown } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Subscription } from 'rxjs';
import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { Principal } from '../auth/auth.types.js';
import { JwtAuthProvider } from '../auth/jwt-auth.provider.js';
import { roleAllows } from '../common/permissions/utils/role-allows.js';
import { RealtimeBus } from './realtime-bus.service.js';
import type { RealtimeMessage } from './realtime.types.js';

interface SocketData {
  principal: Principal;
  expiresAt: number;
}

const roomOf = {
  tenant: (tenantId: string) => `tenant:${tenantId}`,
  // Named under the company, so joining one can never reach another company's shipment.
  shipment: (tenantId: string, id: string) => `shipment:${tenantId}:${id}`,
  session: (sessionId: string) => `session:${sessionId}`,
};

const shipmentRef = z.object({ shipmentId: z.uuid() });

/**
 * Live updates for staff. Clients only say which shipment they are looking at and that they are
 * typing: every write goes through REST. A socket lives no longer than its access token, and drops
 * as soon as its session is revoked.
 */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnApplicationShutdown {
  @WebSocketServer() private server: Server;
  private subscription?: Subscription;

  constructor(
    private readonly auth: JwtAuthProvider,
    private readonly bus: RealtimeBus,
  ) {}

  afterInit(server: Server): void {
    server.use((socket, next) => {
      this.admit(socket).then(
        (ok) => next(ok ? undefined : new Error('UNAUTHORIZED')),
        () => next(new Error('UNAVAILABLE')),
      );
    });
    this.subscription = this.bus.messages.subscribe((message) => this.deliver(message));
  }

  handleConnection(socket: Socket): void {
    const { principal, expiresAt } = socket.data as SocketData;
    const { tenantId, userId, sessionId, fullName } = principal;
    void socket.join([roomOf.tenant(tenantId), roomOf.session(sessionId)]);

    const expiry = setTimeout(() => socket.disconnect(true), expiresAt - Date.now());
    socket.on('disconnect', () => clearTimeout(expiry));

    const on = (event: string, handle: (shipmentId: string) => void) =>
      socket.on(event, (body: unknown) => {
        const parsed = shipmentRef.safeParse(body);
        if (parsed.success) handle(parsed.data.shipmentId);
      });
    on('shipment:join', (id) => void socket.join(roomOf.shipment(tenantId, id)));
    on('shipment:leave', (id) => void socket.leave(roomOf.shipment(tenantId, id)));
    on('shipment:typing', (shipmentId) => {
      if (!socket.rooms.has(roomOf.shipment(tenantId, shipmentId))) return;
      const data = { shipmentId, userId, name: fullName };
      void this.bus.emit(tenantId, 'typing', data, shipmentId);
    });
  }

  onApplicationShutdown(): void {
    this.subscription?.unsubscribe();
  }

  private async admit(socket: Socket): Promise<boolean> {
    const token: unknown = socket.handshake.auth.token;
    if (typeof token !== 'string') return false;
    const found = await this.auth.identify(token);
    if (!found || !roleAllows(found.principal.role, 'operate')) return false;
    socket.data = found satisfies SocketData;
    return true;
  }

  private deliver(message: RealtimeMessage): void {
    if (message.kind === 'event') {
      const { tenantId, shipmentId, name, data } = message;
      const room = shipmentId ? roomOf.shipment(tenantId, shipmentId) : roomOf.tenant(tenantId);
      this.server.local.to(room).emit(name, data);
      return;
    }
    const { sessionId, userId, tenantId } = message;
    if (sessionId) this.server.local.in(roomOf.session(sessionId)).disconnectSockets(true);
    if (!userId) return;
    for (const socket of this.server.of('/').sockets.values()) {
      const { principal } = socket.data as SocketData;
      if (principal.userId === userId && (!tenantId || principal.tenantId === tenantId))
        socket.disconnect(true);
    }
  }
}

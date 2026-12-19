import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import {
  Flight,
  Shipment,
  ShipmentItem,
  ShipmentStatusHistory,
  TicketLeg,
} from '../database/models/index.js';
import { PortalController } from './controllers/portal.controller.js';
import { PortalService } from './services/portal.service.js';

@Module({
  imports: [
    SequelizeModule.forFeature([Shipment, ShipmentItem, ShipmentStatusHistory, Flight, TicketLeg]),
  ],
  controllers: [PortalController],
  providers: [PortalService],
})
export class PortalModule {}

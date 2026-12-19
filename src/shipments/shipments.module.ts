import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { FlightLimitService } from '../common/travel/flight-limit.service.js';
import { LegLoadService } from '../common/travel/leg-load.service.js';
import {
  Category,
  Customer,
  CustomerAddress,
  CustomerPhone,
  Flight,
  Shipment,
  ShipmentItem,
  ShipmentStatusHistory,
  Ticket,
  TicketLeg,
} from '../database/models/index.js';
import { ShipmentsController } from './controllers/shipments.controller.js';
import { ShipmentLegsService } from './services/shipment-legs.service.js';
import { ShipmentsService } from './services/shipments.service.js';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Shipment,
      ShipmentItem,
      ShipmentStatusHistory,
      Customer,
      CustomerAddress,
      CustomerPhone,
      Category,
      Ticket,
      TicketLeg,
      Flight,
    ]),
  ],
  controllers: [ShipmentsController],
  providers: [ShipmentsService, ShipmentLegsService, LegLoadService, FlightLimitService],
})
export class ShipmentsModule {}

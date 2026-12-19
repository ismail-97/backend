import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import {
  BaggageType,
  Flight,
  Ticket,
  TicketLeg,
  TicketLegBaggage,
  Traveler,
} from '../database/models/index.js';
import { TicketsController } from './controllers/tickets.controller.js';
import { TicketLegsService } from './services/ticket-legs.service.js';
import { TicketsService } from './services/tickets.service.js';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Ticket,
      TicketLeg,
      TicketLegBaggage,
      Flight,
      Traveler,
      BaggageType,
    ]),
  ],
  controllers: [TicketsController],
  providers: [TicketsService, TicketLegsService],
})
export class TicketsModule {}

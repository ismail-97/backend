import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Airline, Flight, TicketLeg } from '../database/models/index.js';
import { FlightsController } from './controllers/flights.controller.js';
import { FlightsService } from './services/flights.service.js';

@Module({
  imports: [SequelizeModule.forFeature([Flight, Airline, TicketLeg])],
  controllers: [FlightsController],
  providers: [FlightsService],
})
export class FlightsModule {}

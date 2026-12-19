import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Shipment, ShipmentMessage, ShipmentReadState, User } from '../database/models/index.js';
import { ChatController } from './controllers/chat.controller.js';
import { ChatService } from './services/chat.service.js';

@Module({
  imports: [SequelizeModule.forFeature([ShipmentMessage, ShipmentReadState, Shipment, User])],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}

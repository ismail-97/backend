import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { Principal } from '../../auth/auth.types.js';
import { idParamSchema } from '../../common/master-data/schemas/master.schemas.js';
import { AccessPolicy } from '../../common/permissions/policies/access.policy.js';
import {
  createMessageSchema,
  listMessagesQuerySchema,
  unreadQuerySchema,
  type CreateMessageDto,
  type ListMessagesQuery,
  type UnreadQuery,
} from '../schemas/chat.schemas.js';
import { ChatService } from '../services/chat.service.js';

@Controller()
export class ChatController {
  constructor(private readonly service: ChatService) {}

  @Can(AccessPolicy, 'operate')
  @Get('shipments/:id/messages')
  list(
    @CurrentUser() user: Principal,
    @Param('id', { schema: idParamSchema }) id: string,
    @Query({ schema: listMessagesQuerySchema }) query: ListMessagesQuery,
  ) {
    return this.service.list(user, id, query);
  }

  @Can(AccessPolicy, 'operate')
  @Post('shipments/:id/messages')
  post(
    @CurrentUser() user: Principal,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: createMessageSchema }) dto: CreateMessageDto,
  ) {
    return this.service.post(user, id, dto.body);
  }

  @Can(AccessPolicy, 'operate')
  @Post('shipments/:id/messages/read')
  @HttpCode(204)
  read(@CurrentUser() user: Principal, @Param('id', { schema: idParamSchema }) id: string) {
    return this.service.markRead(user, id);
  }

  @Can(AccessPolicy, 'operate')
  @Get('unread-messages')
  unread(@CurrentUser() user: Principal, @Query({ schema: unreadQuerySchema }) query: UnreadQuery) {
    return this.service.unread(user, query.ids);
  }
}

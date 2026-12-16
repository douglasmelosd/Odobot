import { Controller, Post, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service';
import { AuthGuard } from '@nestjs/passport';
import { DentistaAuthGuard } from '../auth/dentista-auth.guard';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { SendChatMessageDto } from './dto/send-chat-message.dto';

@Controller('chat')
@UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('session')
  createDentistSession(@Req() request: AuthenticatedRequest) {
    return this.chatService.getOrCreateDentistSession(request.user.userId);
  }

  @Post(':threadId/message')
  sendMessage(
    @Req() request: AuthenticatedRequest,
    @Param('threadId') threadId: string,
    @Body() body: SendChatMessageDto,
  ) {
    return this.chatService.sendMessageForDentist(
      request.user.userId,
      threadId,
      body.message,
    );
  }
}

import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { Chat } from './entities/chat.entity';
import { Assistente } from '../assistentes/entities/assistente.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Chat, Assistente]),
    AuthModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}

import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Chat } from './entities/chat.entity';
import { IsNull, Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { randomUUID } from 'node:crypto';
import { Assistente } from '../assistentes/entities/assistente.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Chat) private readonly chatRepository: Repository<Chat>,
    @InjectRepository(Assistente) private readonly assistenteRepository: Repository<Assistente>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async getOrCreateDentistSession(dentistaId: number) {
    let assistant = await this.assistenteRepository.findOneBy({
      dentistaId,
      ativo: true,
    });

    if (!assistant) {
      const inactiveAssistant = await this.assistenteRepository.findOneBy({
        dentistaId,
      });
      if (inactiveAssistant) {
        throw new ConflictException(
          'O assistente do consultório está inativo.',
        );
      }

      assistant = await this.assistenteRepository.save(
        this.assistenteRepository.create({
          dentistaId,
          nome: 'Odobot',
          descricao: 'Assistente virtual do consultório.',
          ativo: true,
        }),
      );
    }

    const existingConversation = await this.chatRepository.findOne({
      where: {
        assistenteId: assistant.id,
        dentistaId,
        pacienteId: IsNull(),
        status: 'ATIVA',
      },
      order: { dataCriacao: 'DESC' },
    });

    if (existingConversation) {
      return { threadId: existingConversation.threadId };
    }

    const conversation = await this.chatRepository.save(
      this.chatRepository.create({
        assistenteId: assistant.id,
        dentistaId,
        pacienteId: null,
        threadId: randomUUID(),
        status: 'ATIVA',
      }),
    );

    return { threadId: conversation.threadId };
  }

  async sendMessageForDentist(
    dentistaId: number,
    threadId: string,
    message: string,
  ) {
    const conversation = await this.chatRepository.findOneBy({
      dentistaId,
      threadId,
      status: 'ATIVA',
    });

    if (!conversation) {
      throw new NotFoundException('Conversa não encontrada.');
    }

    return this.sendToBot(threadId, message);
  }
  async sendToBot(threadId: string, message: string) {
    const agentUrl = this.configService.get<string>(
      'AI_AGENT_URL',
      'http://127.0.0.1:8000',
    );
    const response = await firstValueFrom(
      this.httpService.post(`${agentUrl.replace(/\/+$/, '')}/chat`, {
        session_id: threadId,
        message,
      })
    );

    return response.data;
  }
}

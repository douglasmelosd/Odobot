import { ConflictException, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { of } from 'rxjs';
import { Assistente } from '../assistentes/entities/assistente.entity';
import { Chat } from './entities/chat.entity';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  let service: ChatService;

  const chatRepository = {
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const assistantRepository = {
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const httpService = {
    post: jest.fn(),
  };
  const configService = {
    get: jest.fn((_key: string, defaultValue: string) => defaultValue),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: getRepositoryToken(Chat), useValue: chatRepository },
        { provide: getRepositoryToken(Assistente), useValue: assistantRepository },
        { provide: HttpService, useValue: httpService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('reuses the active session belonging to the dentist', async () => {
    assistantRepository.findOneBy.mockResolvedValue({
      id: 3,
      dentistaId: 7,
      ativo: true,
    });
    chatRepository.findOne.mockResolvedValue({
      id: 11,
      assistenteId: 3,
      dentistaId: 7,
      pacienteId: null,
      threadId: 'dentist-session',
      status: 'ATIVA',
    });

    await expect(service.getOrCreateDentistSession(7)).resolves.toEqual({
      threadId: 'dentist-session',
    });
    expect(chatRepository.save).not.toHaveBeenCalled();
  });

  it('creates an assistant and a session when the dentist has none', async () => {
    assistantRepository.findOneBy.mockResolvedValue(null);
    assistantRepository.create.mockImplementation((value) => ({
      id: 5,
      ...value,
    }));
    assistantRepository.save.mockImplementation(async (value) => value);
    chatRepository.findOne.mockResolvedValue(null);
    chatRepository.create.mockImplementation((value) => value);
    chatRepository.save.mockImplementation(async (value) => ({
      id: 12,
      ...value,
    }));

    const result = await service.getOrCreateDentistSession(7);

    expect(assistantRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        dentistaId: 7,
        nome: 'Odobot',
        ativo: true,
      }),
    );
    expect(chatRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        assistenteId: 5,
        dentistaId: 7,
        pacienteId: null,
        status: 'ATIVA',
      }),
    );
    expect(result.threadId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('does not create a duplicate when the dentist assistant is inactive', async () => {
    assistantRepository.findOneBy
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 5, dentistaId: 7, ativo: false });

    await expect(service.getOrCreateDentistSession(7)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(assistantRepository.save).not.toHaveBeenCalled();
  });

  it('rejects messages for another dentist conversation', async () => {
    chatRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.sendMessageForDentist(7, 'other-session', 'Olá'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(httpService.post).not.toHaveBeenCalled();
  });

  it('forwards a message for the dentist-owned conversation to the agent', async () => {
    chatRepository.findOneBy.mockResolvedValue({
      threadId: 'dentist-session',
      dentistaId: 7,
      status: 'ATIVA',
    });
    httpService.post.mockReturnValue(
      of({ data: { message: 'Resposta do Odobot.' } }),
    );

    await expect(
      service.sendMessageForDentist(7, 'dentist-session', 'Olá'),
    ).resolves.toEqual({ message: 'Resposta do Odobot.' });
    expect(httpService.post).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/chat',
      { session_id: 'dentist-session', message: 'Olá' },
    );
  });

  it('uses the configured agent URL when forwarding a message', async () => {
    configService.get.mockReturnValue('https://agent.example.test/');
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: getRepositoryToken(Chat), useValue: chatRepository },
        { provide: getRepositoryToken(Assistente), useValue: assistantRepository },
        { provide: HttpService, useValue: httpService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();
    service = module.get<ChatService>(ChatService);
    chatRepository.findOneBy.mockResolvedValue({
      threadId: 'dentist-session',
      dentistaId: 7,
      status: 'ATIVA',
    });
    httpService.post.mockReturnValue(
      of({ data: { message: 'Resposta do Odobot.' } }),
    );

    await service.sendMessageForDentist(7, 'dentist-session', 'Olá');

    expect(httpService.post).toHaveBeenCalledWith(
      'https://agent.example.test/chat',
      { session_id: 'dentist-session', message: 'Olá' },
    );
  });
});

import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Assistente } from './entities/assistente.entity';
import { AssistentesService } from './assistentes.service';

describe('AssistentesService', () => {
  let service: AssistentesService;

  const repository = {
    create: jest.fn(),
    save: jest.fn(),
    findBy: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssistentesService,
        { provide: getRepositoryToken(Assistente), useValue: repository },
      ],
    }).compile();

    service = module.get<AssistentesService>(AssistentesService);
  });

  it('assigns the authenticated dentist when creating an assistant', async () => {
    repository.findOneBy.mockResolvedValue(null);
    const assistant = { nome: 'Odobot', dentistaId: 0, ativo: false };
    repository.create.mockReturnValue(assistant);
    repository.save.mockResolvedValue(assistant);

    await service.create({ nome: 'Odobot' }, 7);

    expect(repository.create).toHaveBeenCalledWith({ nome: 'Odobot' });
    expect(assistant).toMatchObject({ dentistaId: 7, ativo: true });
  });

  it('rejects creating a second assistant for the dentist', async () => {
    repository.findOneBy.mockResolvedValue({ id: 2, dentistaId: 7 });

    await expect(service.create({ nome: 'Outro' }, 7)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('limits list queries to the authenticated dentist', async () => {
    repository.findBy.mockResolvedValue([]);

    await service.findAll(7);

    expect(repository.findBy).toHaveBeenCalledWith({ dentistaId: 7 });
  });

  it('does not return an assistant owned by another dentist', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(3, 7)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.findOneBy).toHaveBeenCalledWith({
      id: 3,
      dentistaId: 7,
    });
  });

  it('scopes updates and deletes to the authenticated dentist', async () => {
    repository.findOneBy.mockResolvedValue({ id: 3, dentistaId: 7 });
    repository.update.mockResolvedValue({ affected: 1 });
    repository.delete.mockResolvedValue({ affected: 1 });

    await service.update(3, 7, { nome: 'Odobot atualizado' });
    await service.remove(3, 7);

    expect(repository.update).toHaveBeenCalledWith(
      { id: 3, dentistaId: 7 },
      { nome: 'Odobot atualizado' },
    );
    expect(repository.delete).toHaveBeenCalledWith({ id: 3, dentistaId: 7 });
  });
});

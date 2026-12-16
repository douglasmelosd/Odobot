import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Atendimento } from './entities/atendimento.entity';
import { AtendimentosService } from './atendimentos.service';

describe('AtendimentosService', () => {
  let service: AtendimentosService;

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
        AtendimentosService,
        { provide: getRepositoryToken(Atendimento), useValue: repository },
      ],
    }).compile();

    service = module.get<AtendimentosService>(AtendimentosService);
  });

  it('assigns the authenticated dentist when creating an atendimento', async () => {
    const dto = {
      nome: 'Consulta',
      descricao: null,
      duracao: 30,
      valor: 100,
    };
    const atendimento = { id: 1, ...dto, dentistaId: 0 };
    repository.create.mockReturnValue(atendimento);
    repository.save.mockResolvedValue(atendimento);

    await service.create(dto, 7);

    expect(repository.create).toHaveBeenCalledWith(dto);
    expect(atendimento.dentistaId).toBe(7);
  });

  it('limits list queries to the authenticated dentist', async () => {
    repository.findBy.mockResolvedValue([]);

    await service.findAll(7);

    expect(repository.findBy).toHaveBeenCalledWith({ dentistaId: 7 });
  });

  it('does not return an atendimento owned by another dentist', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(3, 7)).rejects.toThrow(
      'Atendimento não encontrado.',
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

    await service.update(3, 7, { nome: 'Consulta atualizada' });
    await service.remove(3, 7);

    expect(repository.update).toHaveBeenCalledWith(
      { id: 3, dentistaId: 7 },
      { nome: 'Consulta atualizada' },
    );
    expect(repository.delete).toHaveBeenCalledWith({ id: 3, dentistaId: 7 });
  });
});

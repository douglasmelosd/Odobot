import { Test, TestingModule } from '@nestjs/testing';
import { DentistasService } from './dentistas.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Dentista } from './entities/dentista.entity';
import { CreateDentistaDto } from './dto/create-dentista.dto';

describe('DentistasService', () => {
  let service: DentistasService;

  const mockDentistaRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOneBy: jest.fn(),
  }

  const dentista = {
    nome: 'João da Silva',
    cro: 'CRO-RJ 999999',
    email: 'joao@email.com',
    telefone: '21999999999',
    senha: 'senha123',
  } as Dentista;
 

  beforeEach(async () => {

    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [DentistasService, {
        provide: getRepositoryToken(Dentista),
        useValue: mockDentistaRepository,
      }],
    }).compile();

    service = module.get<DentistasService>(DentistasService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a dentista', async () => {
    
    const createDentistaDto: CreateDentistaDto = {
      nome: dentista.nome,
      cro: dentista.cro,
      email: dentista.email,
      telefone: dentista.telefone,
      senha: dentista.senha,
    }

    // Procura para ver se há algum dentista.
    mockDentistaRepository.findOneBy.mockResolvedValue(null);

    // Cria a instância do dentista
    mockDentistaRepository.create.mockReturnValue(dentista);

    // Salva seu registro no banco de dados.
    mockDentistaRepository.save.mockResolvedValue(dentista);

    const result = await service.create(createDentistaDto);

    expect(mockDentistaRepository.findOneBy).toHaveBeenCalledWith({
      email: createDentistaDto.email,
    });
    expect(mockDentistaRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: createDentistaDto.email,
        senha: expect.not.stringMatching(createDentistaDto.senha),
      }),
    );
    expect(result.email).toBe(createDentistaDto.email);
  });


});

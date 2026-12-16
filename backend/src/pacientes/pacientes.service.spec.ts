
// Importa ferramentas do NestJS para construir um ambiente isolado de testes.
import { Test, TestingModule } from '@nestjs/testing';

// Importa o service que será testado.
import { PacientesService } from './pacientes.service';

// Obtém o token de injeção utilizado pelo NestJS para identificar
// o repositório associado a uma entidade do TypeORM.
import { getRepositoryToken } from '@nestjs/typeorm';

// Importa a entidade que representa a tabela pacientes.
import { Paciente } from './entities/paciente.entity';

import { CreatePacienteDto } from './dto/create-paciente.dto';
import * as bcrypt from 'bcrypt';

// describe() agrupa testes que pertencem ao mesmo contexto.
// Neste caso, todos os testes relacionados ao PacientesService.
describe('PacientesService', () => {

  // Declara uma variável que receberá a instância do service.
  // Usamos let porque atribuiremos seu valor posteriormente,
  // depois que o módulo de testes for construído.
  let service: PacientesService;

  // Declara uma variável que receberá a instância do paciente.
  // Prepara um objeto que representa um paciente.
    const paciente = {
      id: 12,
      nome: 'João da Silva',
      cpf: '123.456.789-00',
      email: 'joao@email.com',
      telefone: '21999999999',
      senha: 'senha123',
      dentistaCadastradorId: 7,
    } as Paciente;

  // Cria um objeto que simula o repositório real do TypeORM.
  // Não haverá conexão com o MySQL durante estes testes.
  const mockPacienteRepository = {

    // jest.fn() cria uma função simulada.
    // Podemos verificar chamadas, argumentos e configurar retornos.
    create: jest.fn(),

    // Simula o método responsável por persistir os dados.
    save: jest.fn(),

    // Simula a busca de um paciente por determinadas condições.
    findOneBy: jest.fn(),
    findBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  }


  // beforeEach() executa este bloco antes de CADA teste.
  // Assim, cada teste recebe um ambiente preparado.
  beforeEach(async () => {

    // Limpa o histórico de chamadas dos mocks.
    // Evita que chamadas de um teste interfiram nas verificações de outro.
    // Não remove implementações nem valores de retorno configurados.
    jest.clearAllMocks();


    // Cria um módulo de testes do NestJS.
    // TestingModule é o tipo da estrutura que será construída.
    // await aguarda a construção, pois compile() é assíncrono.
    const module: TestingModule = await Test.createTestingModule({

      // Registra os providers que estarão disponíveis no módulo.
      providers: [

        // Registra o service real que queremos testar.
        PacientesService,

        {
          // Informa o token correspondente ao repositório de Paciente.
          // É o mesmo token utilizado por @InjectRepository(Paciente)
          // no construtor do PacientesService.
          provide: getRepositoryToken(Paciente),

          // Quando o NestJS solicitar esse token, entrega este objeto
          // simulado em vez do repositório real do banco de dados.
          useValue: mockPacienteRepository
        },
      ],

    // Finaliza a construção do módulo e resolve suas dependências.
    }).compile();


    // Recupera a instância do PacientesService criada pelo NestJS.
    // O service recebe automaticamente o mockPacienteRepository
    // por meio da injeção de dependências.
    service = module.get<PacientesService>(PacientesService);

  });


  // Primeiro teste: verifica se o service foi construído corretamente.
  it('should be defined', () => {

    // expect() define o valor que será verificado.
    // toBeDefined() espera que ele não seja undefined.
    expect(service).toBeDefined();

  });


  // Segundo teste: pretende verificar a criação de um paciente.
  it('should create a paciente', async () => {

    const createPacienteDto: CreatePacienteDto = {
      nome: paciente.nome,
      cpf: paciente.cpf,
      email: paciente.email,
      telefone: paciente.telefone,
      senha: paciente.senha,
    };

    // Configura o mock para simular uma busca sem resultados.
    // mockResolvedValue(null) significa que, quando findOneBy()
    // for chamado e aguardado com await, ele resolverá para null.
    //
    // Isso representa o cenário em que o e-mail ainda não está cadastrado.
    mockPacienteRepository.findOneBy.mockResolvedValue(null);

    // ATENÇÃO:
    // O teste ainda está incompleto.
    // Precisaremos preparar os dados, configurar o retorno de save(),
    // executar service.create() e verificar o comportamento esperado.
    mockPacienteRepository.create.mockReturnValue(paciente);

    // Salva no banco de dados.
    mockPacienteRepository.save.mockResolvedValue(paciente);
  
    const result = await service.create(createPacienteDto, 7);

    expect(mockPacienteRepository.findOneBy).toHaveBeenCalledWith({
      email: createPacienteDto.email,
    });
    expect(mockPacienteRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: createPacienteDto.email,
        dentistaCadastradorId: 7,
      }),
    );
    const savedPatient = mockPacienteRepository.create.mock.calls[0][0];
    expect(await bcrypt.compare(createPacienteDto.senha, savedPatient.senha)).toBe(true);
    expect(result.email).toBe(createPacienteDto.email);

  });


});

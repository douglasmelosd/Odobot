import { Test, TestingModule } from '@nestjs/testing';
import { DentistasController } from './dentistas.controller';
import { DentistasService } from './dentistas.service';

describe('DentistasController', () => {
  let controller: DentistasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DentistasController],
      providers: [
        {
          provide: DentistasService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<DentistasController>(DentistasController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

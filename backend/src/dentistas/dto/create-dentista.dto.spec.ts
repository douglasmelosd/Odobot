import { validate } from 'class-validator';
import { Sexo } from '../../pacientes/enums/sexo.enum';
import { CreateDentistaDto } from './create-dentista.dto';

function createDto(sexo?: unknown): CreateDentistaDto {
  const dto = Object.assign(new CreateDentistaDto(), {
    nome: 'Joana da Silva',
    cro: 'CRO-SP 123456',
    email: 'joana@example.com',
    telefone: '11999999999',
    senha: 'senha123',
  });

  if (sexo !== undefined) Object.assign(dto, { sexo });
  return dto;
}

describe('CreateDentistaDto', () => {
  it('requires an explicit sex selection', async () => {
    const errors = await validate(createDto());

    expect(errors.map((error) => error.property)).toContain('sexo');
  });

  it.each([Sexo.M, Sexo.F, Sexo.NAO_INFORMADO])(
    'accepts the selected sex value %s',
    async (sexo) => {
      const errors = await validate(createDto(sexo));

      expect(errors).toHaveLength(0);
    },
  );

  it('rejects values outside the sex enum', async () => {
    const errors = await validate(createDto('X'));

    expect(errors.map((error) => error.property)).toContain('sexo');
  });
});

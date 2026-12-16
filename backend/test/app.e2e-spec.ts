import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/atendimentos (GET) requires dentist authentication', () => {
    return request(app.getHttpServer()).get('/atendimentos').expect(401);
  });

  it('/assistentes (GET) requires dentist authentication', () => {
    return request(app.getHttpServer()).get('/assistentes').expect(401);
  });

  it('/especialidades (GET) remains public', () => {
    return request(app.getHttpServer()).get('/especialidades').expect(200);
  });

  it('/especialidades (POST) rejects dentist tokens', async () => {
    const token = await app
      .get(JwtService)
      .signAsync({ sub: 1, role: 'dentista' });

    return request(app.getHttpServer())
      .post('/especialidades')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Especialidade de teste' })
      .expect(403);
  });

  afterEach(async () => {
    await app.close();
  });
});

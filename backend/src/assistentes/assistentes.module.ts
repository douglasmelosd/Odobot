import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssistentesService } from './assistentes.service';
import { AssistentesController } from './assistentes.controller';
import { Assistente } from './entities/assistente.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Assistente]), AuthModule],
  controllers: [AssistentesController],
  providers: [AssistentesService],
})
export class AssistentesModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DentistasService } from './dentistas.service';
import { DentistasController } from './dentistas.controller';
import { Dentista } from './entities/dentista.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Dentista]), AuthModule],
  controllers: [DentistasController],
  providers: [DentistasService],
})
export class DentistasModule {}

import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Dentista } from "../dentistas/entities/dentista.entity";
import { Paciente } from "../pacientes/entities/paciente.entity";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from "@nestjs/passport";
import { JwtStrategy } from './jwt.strategy';
import { DentistaAuthGuard } from './dentista-auth.guard';
import { AdminAuthGuard } from './admin-auth.guard';

@Module({
    imports: [
        TypeOrmModule.forFeature([Dentista, Paciente]),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>('JWT_SECRET'),
                signOptions: { expiresIn: '1h' },
            }),
        }),
    ],
    controllers: [AuthController],
    providers: [AuthService, JwtStrategy, DentistaAuthGuard, AdminAuthGuard],
    exports: [DentistaAuthGuard, AdminAuthGuard],
})



export class AuthModule {}
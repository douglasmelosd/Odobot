import { Body, Post, Controller, Get, UseGuards } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { AuthGuard } from "@nestjs/passport";

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('dentista/login') 
    loginDentista(@Body() credentials: LoginDto) {
        return this.authService.validateDentist(credentials);
    }

    @Post('paciente/login') 
    loginPaciente(@Body() credentials: LoginDto) {
        return this.authService.validatePatient(credentials);
    }

    @Get('me')
    @UseGuards(AuthGuard('jwt'))
    me() {
        return { authenticated: true };
    }
    
}
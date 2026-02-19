import { Injectable } from '@nestjs/common';
import { TokenService } from './token.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserService } from 'src/user/user.service';
import { RegistrationDto } from './dto/register-auth.dto';
import { AuthorizationDto } from './dto/authorization-role.dto';
import { HttpException, HttpStatus } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { User } from '@prisma/client';
@Injectable()
export class AuthService {
  constructor(
    private readonly tokenService: TokenService,
    private prisma: PrismaService,
    private userService: UserService,
  ) {}

  async registration(dto: RegistrationDto) {
    const user = await this.userService.registration({
      username: dto.username,
      password: dto.password,
      email: dto.email,
      phone: dto.phone,
    });

    const tokens = this.tokenService.generateTokens({
      id: user.id,
      email: user.email,
      role: user.roleId,
    });

    await this.tokenService.saveToken(user.id, tokens.refreshToken);

    return { user, ...tokens };
  }

  async login(dto: AuthorizationDto) {
    let user: User | null = null;
    console.log('1');
    if (dto.email) {
      user = await this.userService.findUserByEmail(dto.email);
    } else if (dto.phone) {
      user = await this.userService.findUserByPhone(dto.phone);
    } else {
      throw new HttpException(
        'Email или телефон не указан',
        HttpStatus.BAD_REQUEST,
      );
    }

    const isPassEquals = await bcrypt.compare(dto.password, user.password);
    if (!isPassEquals) {
      throw new HttpException('Неверный пароль', HttpStatus.BAD_REQUEST);
    }

    const tokens = await this.tokenService.generateTokens({
      id: user.id,
      email: user.email,
      role: user.roleId, // исправлено
    });

    await this.tokenService.saveToken(user.id, tokens.refreshToken);
    console.log('1');
    return { user, ...tokens };
  }

  async exit(refreshToken: string) {
    await this.tokenService.removeToken(refreshToken);
    return { success: true };
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new HttpException('Не авторизован', HttpStatus.UNAUTHORIZED);
    }

    const userData = this.tokenService.validateRefreshToken(refreshToken);
    if (!userData) {
      throw new HttpException('Не авторизован', HttpStatus.UNAUTHORIZED);
    }

    const tokenFromDb = await this.tokenService.findToken(refreshToken);
    if (!tokenFromDb) {
      throw new HttpException('Не авторизован', HttpStatus.UNAUTHORIZED);
    }

    const user = await this.userService.findUserById(userData.id);

    const tokens = await this.tokenService.generateTokens({
      id: user.id,
      email: user.email,
      role: user.roleId, // исправлено
    });

    await this.tokenService.saveToken(user.id, tokens.refreshToken);

    return { user, ...tokens };
  }

  async findByUser(id: number) {
    return await this.userService.findUserById(id);
  }
}

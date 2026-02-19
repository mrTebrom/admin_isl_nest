import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

type JwtPayload = { id: number; email: string; role: number | string };

@Injectable()
export class TokenService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  generateTokens(payload: JwtPayload) {
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET,
      expiresIn: '15m', // приведи в соответствие с JwtModule
    });

    const jti =
      (globalThis as any).crypto?.randomUUID?.() ??
      `${Date.now()}-${Math.random()}`;

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '30d',
      jwtid: jti, // ← делает строку refresh уникальной
    });

    return { accessToken, refreshToken };
  }

  validateAccessToken(token: string): JwtPayload | null {
    try {
      return this.jwtService.verify<JwtPayload>(token, {
        secret: process.env.JWT_ACCESS_SECRET,
      });
    } catch {
      return null;
    }
  }

  validateRefreshToken(token: string): JwtPayload | null {
    try {
      return this.jwtService.verify<JwtPayload>(token, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
    } catch {
      return null;
    }
  }

  async saveToken(userId: number, refreshToken: string) {
    return this.prisma.token.upsert({
      where: { userId_type: { userId, type: 'REFRESH' } }, // теперь есть @@unique
      create: { userId, token: refreshToken, type: 'REFRESH' },
      update: { token: refreshToken },
    });
  }

  async findToken(refreshToken: string) {
    return this.prisma.token.findUnique({
      where: { token: refreshToken },
    });
  }

  async removeToken(refreshToken: string) {
    return this.prisma.token.deleteMany({
      where: { token: refreshToken },
    });
  }

  async removeTokensByUser(userId: number) {
    return this.prisma.token.deleteMany({
      where: { userId },
    });
  }
}

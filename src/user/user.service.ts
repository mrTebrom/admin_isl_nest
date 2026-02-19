import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { RolesService } from 'src/roles/roles.service';
import { User } from '@prisma/client';

@Injectable()
export class UserService {
  constructor(
    private prisma: PrismaService,
    private roleService: RolesService,
  ) {}

  async registration(dto: CreateUserDto) {
    const exists = await this.existUser(dto.email, dto.phone);
    if (exists)
      throw new HttpException(
        'Пользователь с таким email или телефоном уже существует',
        HttpStatus.BAD_REQUEST,
      );
    const role = await this.roleService.findUserRole();
    const hashedPassword = await this.hashPassword(dto.password);
    const user = await this.prisma.user.create({
      data: { ...dto, password: hashedPassword, roleId: role.id },
    });
    return user;
  }

  async createUser(data: {
    email: string;
    phone: string;
    username?: string;
    password: string;
    roleId: number;
  }): Promise<User> {
    const { roleId, ...userData } = data;
    return await this.prisma.user.create({
      data: {
        ...userData,
        role: {
          connect: { id: roleId },
        },
      },
    });
  }

  async findUserById(id: number): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) {
      throw new HttpException('Пользователь не найден', HttpStatus.NOT_FOUND);
    }
    return user;
  }
  async findUserByEmail(email: string | undefined): Promise<User> {
    if (!email) {
      throw new HttpException('Email не указан', HttpStatus.BAD_REQUEST);
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
    if (!user) {
      throw new HttpException('Пользователь не найден', HttpStatus.NOT_FOUND);
    }
    return user;
  }
  async findUserByPhone(phone: string | undefined): Promise<User> {
    if (!phone) {
      throw new HttpException('Телефон не указан', HttpStatus.BAD_REQUEST);
    }

    const user = await this.prisma.user.findUnique({
      where: { phone },
      include: { role: true },
    });
    if (!user) {
      throw new HttpException('Пользователь не найден', HttpStatus.NOT_FOUND);
    }
    return user;
  }

  // user.service.ts
  async setAvatar(id: number, path: string): Promise<User> {
    const user = await this.prisma.user.update({
      where: { id },
      data: { avatar: path },
      include: { role: true }, // если нужно на фронте
    });
    return user;
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(3);
    return bcrypt.hash(password, salt);
  }
  private async existUser(
    email: string,
    phone: string,
    id?: number,
  ): Promise<boolean> {
    const isId: any = {};
    if (id) isId.id = { not: id };
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email, ...isId },
          { phone, ...isId },
        ],
      },
    });
    return !!user;
  }

  private async getUserByEmailOrNull(
    email: string | undefined,
  ): Promise<User | null> {
    if (!email) return null;
    return this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
  }
}

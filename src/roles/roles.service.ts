import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class RolesService {
  constructor(private prisma: PrismaService) {}

  // Создание роли
  async create(dto: CreateRoleDto): Promise<Role> {
    // Проверяем, существует ли уже роль с таким значением
    const exists = await this.validateExistRole(dto.values);

    // Если роль с таким значением уже существует, выбрасываем исключение
    // с соответствующим сообщением и статусом
    if (exists) {
      throw new HttpException(
        'Роль с таким значением уже существует',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Создаем роль в базе данных
    return this.prisma.role.create({
      data: {
        values: dto.values,
        description: dto.description,
      },
    });
  }

  // Получить одну роль по ID
  async findOne(id: number): Promise<Role> {
    // Ищем роль по ID
    const role = await this.prisma.role.findUnique({
      where: { id },
    });
    // Если роль не найдена, выбрасываем исключение с соответствующим сообщением
    if (!role) {
      throw new HttpException('Роль не найдена', HttpStatus.NOT_FOUND);
    }
    // Возвращаем найденную роль
    return role;
  }

  // Обновить роль
  async update(id: number, dto: UpdateRoleDto): Promise<Role> {
    // Проверяем, существует ли уже роль с таким значением, исключая текущую роль по ID
    const exists = await this.validateExistRole(dto.values, id);
    // Если роль с таким значением уже существует, выбрасываем исключение
    if (exists) {
      throw new HttpException(
        'Роль с таким значением уже существует',
        HttpStatus.BAD_REQUEST,
      );
    }
    // Обновляем роль в базе данных
    return this.prisma.role.update({
      where: { id },
      data: dto,
    });
  }

  // Удалить роль
  async remove(id: number): Promise<Role> {
    return this.prisma.role.delete({
      where: { id },
    });
  }

  async findUserRole(): Promise<Role> {
    return this.prisma.role.upsert({
      where: { values: 'user' },
      update: {},
      create: { values: 'user', description: 'Пользователь' },
    });
  }

  async findRoleName(name: string): Promise<Role> {
    return await this.prisma.role.findUnique({ where: { values: name } });
  }

  // Проверка существования роли с заданным значением
  // Если передан ID, исключаем эту запись из поиска

  private async validateExistRole(
    value: string,
    id?: number,
  ): Promise<boolean> {
    const role = await this.prisma.role.findFirst({
      where: {
        values: value,
        // если id передан — исключаем эту запись из поиска
        ...(id ? { id: { not: id } } : {}),
      },
    });
    return !!role;
  }
}

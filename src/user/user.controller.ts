// src/user/user.controller.ts
import {
  Body,
  Controller,
  Patch,
  Param,
  ParseIntPipe,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { UserService } from './user.service';
import { SetAvatarDto } from './dto/set-avatar.dto';

@Controller('user')
export class UserController {
  constructor(private readonly users: UserService) {}

  // PATCH /api/user/:id/avatar  body: { avatar: "/uploads/xxx.png" }
  @Patch(':id/avatar')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async setAvatar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetAvatarDto,
  ) {
    // можно добавить простую санити‑проверку пути (по желанию)
    if (!dto.avatar.startsWith('/uploads/')) {
      // если хочешь, можно просто нормализовать: dto.avatar = '/uploads/' + dto.avatar
      throw new Error('Некорректный путь к аватару');
    }

    // вернём обновлённого пользователя (удобнее на фронте)
    return this.users.setAvatar(id, dto.avatar);
  }
}

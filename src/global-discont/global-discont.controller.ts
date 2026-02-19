// src/global-discont/global-discont.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
} from '@nestjs/common';
import { GlobalDiscontService } from './global-discont.service';
import { CreateGlobalDiscontDto } from './dto/create-global-discont.dto';

@Controller('global-discont')
export class GlobalDiscontController {
  constructor(private readonly service: GlobalDiscontService) {}

  // Создать запись (если isActive=true — станет единственной активной)
  @Post()
  create(@Body() dto: CreateGlobalDiscontDto) {
    return this.service.create(dto);
  }

  // Текущая скидка: последняя активная (updatedAt DESC, затем id DESC)
  @Get('current')
  current() {
    return this.service.findCurrent();
  }

  // Удалить запись по id
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
  }
}

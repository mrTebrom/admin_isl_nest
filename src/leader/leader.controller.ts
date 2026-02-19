import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { LeaderService } from './leader.service';
import { CreateLeaderDto } from './dto/create-leader.dto';
import { UpdateLeaderDto } from './dto/update-leader.dto';

@Controller('leader')
export class LeaderController {
  constructor(private readonly service: LeaderService) {}

  @Post()
  create(@Body() dto: CreateLeaderDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() dto: UpdateLeaderDto) {
  //   return this.service.update(+id, dto);
  // }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(+id);
  }

  @Patch(':id/reorder')
  reorder(@Param('id') id: string, @Body() body: { order: number }) {
    return this.service.reorder(+id, Number(body.order));
  }
}

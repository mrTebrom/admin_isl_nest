import {
  Body,
  Controller,
  Post,
  Get,
  Query,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '@prisma/client';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  async create(@Body() dto: CreateOrderDto) {
    return this.orders.create(dto);
  }

  // список заказов: /api/orders?status=NEW&take=50&cursor=123
  @Get()
  async list(
    @Query('status') status?: OrderStatus,
    @Query('take') takeStr?: string,
    @Query('cursor') cursorStr?: string,
  ) {
    const take = Math.min(Math.max(Number(takeStr ?? 50), 1), 200);
    const cursor = cursorStr ? Number(cursorStr) : undefined;
    return this.orders.list({ status, take, cursor });
  }

  // один заказ: /api/orders/:id
  @Get(':id')
  async getOne(@Param('id', ParseIntPipe) id: number) {
    return this.orders.findOne(id);
  }
}

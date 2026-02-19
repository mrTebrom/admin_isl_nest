import { PrismaService } from './../prisma/prisma.service';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { TELEGRAM_BOT } from './tokens';
import type { Telegraf, Context } from 'telegraf';
import { OrderStatus } from '@prisma/client';
import { TelegramService } from './telegram.service';

@Injectable()
export class TelegramUpdates implements OnModuleInit {
  constructor(
    @Inject(TELEGRAM_BOT) private readonly bot: Telegraf<Context>,
    private readonly prisma: PrismaService,
    private readonly tg: TelegramService,
  ) {}

  onModuleInit() {
    const chatId = String(process.env.TELEGRAM_CHAT_ID);

    this.bot.action(/^ord:(\d+):(take|untake|close|noop)$/, async (ctx) => {
      try {
        const m = ctx.match as RegExpExecArray;
        const orderId = Number(m[1]);
        const action = m[2] as 'take' | 'untake' | 'close' | 'noop';
        const from = ctx.from!;
        const myTgId = String(from.id);
        const myUsername = from.username;

        // безопасность: один чат
        const msgChatId = String(
          (ctx.update as any).callback_query?.message?.chat?.id,
        );
        if (msgChatId !== chatId) return;

        // грузим заказ
        const order = await this.prisma.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        });
        if (!order) return;

        let updated = order;

        if (action === 'take') {
          if (!order.takenByTgId) {
            updated = await this.prisma.order.update({
              where: { id: orderId },
              data: { status: OrderStatus.IN_PROGRESS, takenByTgId: myTgId },
              include: { items: true },
            });
          }
        } else if (action === 'untake') {
          if (order.takenByTgId === myTgId) {
            updated = await this.prisma.order.update({
              where: { id: orderId },
              data: { status: OrderStatus.NEW, takenByTgId: null },
              include: { items: true },
            });
          }
        } else if (action === 'close') {
          updated = await this.prisma.order.update({
            where: { id: orderId },
            data: { status: OrderStatus.DONE, closedByTgId: myTgId },
            include: { items: true },
          });
        }

        await this.tg.editOrderMessage(
          updated,
          myUsername,
          updated.takenByTgId === myTgId,
        );
        await ctx.answerCbQuery(); // UX
      } catch (e) {
        await (ctx.answerCbQuery?.('Ошибка, попробуйте ещё раз') ??
          Promise.resolve());
      }
    });
  }
}

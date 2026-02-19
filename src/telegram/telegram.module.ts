import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TELEGRAM_BOT } from './tokens'; // ← из tokens.ts
import { TelegramService } from './telegram.service';
import { TelegramUpdates } from './telegram.updates'; // ← правильный файл

@Module({
  providers: [
    {
      provide: TELEGRAM_BOT,
      useFactory: async () => {
        const mod: any = await import('telegraf'); // ESM-импорт OK
        const Telegraf = mod.Telegraf ?? mod.default;
        const token = process.env.TELEGRAM_BOT_TOKEN;
        if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
        return new Telegraf(token);
      },
    },
    TelegramService,
    TelegramUpdates,
    PrismaService,
  ],
  exports: [TELEGRAM_BOT, TelegramService, TelegramUpdates],
})
export class TelegramModule {}

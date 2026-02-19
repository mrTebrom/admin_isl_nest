import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as express from 'express';
import * as cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';
import { ADMIN, UPLOADS_DIR } from './common/uploads-path';
import type { Telegraf } from 'telegraf'; // <-- только тип
import { TELEGRAM_BOT } from './telegram/tokens';
import { join } from 'path';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  // app.setGlobalPrefix('api');
  app.use(cookieParser());
  const allowList = new Set([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:1234',
    'http://127.0.0.1:1234',
    'http://89.35.125.226:1234',
    'http://89.35.125.226',
    'https://avto-shap.kz',
    'http://avto-shap.kz',
    'https://www.avto-shap.kz',
    'http://www.avto-shap.kz',
  ]);
  app.enableCors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // прямой заход
      if (allowList.has(origin)) return cb(null, true);
      if (/^http:\/\/localhost:\d+$/.test(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked: ${origin}`), false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Length'],
  });

  app.use('/uploads', express.static(UPLOADS_DIR));

  const expressApp = app.getHttpAdapter().getInstance();
  // 2. SPA fallback (на все маршруты внутри админки)
  expressApp.get(/^\/admin(?:\/.*)?$/, (_req, res) => {
    res.sendFile(join(ADMIN, 'index.html'));
  });

  // 1) Сначала поднимаем HTTP сервер
  const PORT = 1234;
  await app.listen(PORT, '0.0.0.0');

  // 2) Потом — Telegraf, в фоне, с защитой от падений
  const bot = app.get<Telegraf>(TELEGRAM_BOT);

  (async () => {
    try {
      // await bot.telegram.deleteWebhook({ drop_pending_updates: false });
    } catch (e: any) {
      console.warn(
        'TG deleteWebhook failed:',
        e?.response?.data ?? e?.message ?? e,
      );
    }

    try {
      await bot.launch({ allowedUpdates: ['callback_query', 'message'] });
      console.log('[Nest] Telegram bot launched (polling)');
    } catch (e: any) {
      console.error(
        'TG launch failed (bot will be disabled):',
        e?.response?.data ?? e?.message ?? e,
      );
    }
  })();

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}
bootstrap();

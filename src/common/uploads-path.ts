// src/common/uploads-path.ts
import { existsSync, mkdirSync } from 'fs';
import { resolve } from 'path';

export const UPLOADS_DIR = resolve(process.cwd(), 'uploads');

// гарантируем, что каталог существует
if (!existsSync(UPLOADS_DIR)) {
  mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const ADMIN = resolve(process.cwd(), '../admin/dist');

// проверяем существование папки админки
if (!existsSync(ADMIN)) {
  console.warn(`⚠️  Admin folder not found at: ${ADMIN}`);
  console.warn('Make sure admin build is placed in the correct location');
}

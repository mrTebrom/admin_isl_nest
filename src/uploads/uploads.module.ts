import { Global, Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

import { UploadsService } from './uploads.service';
import { UploadsController } from './uploads.controller';
import { UPLOADS_DIR } from '../common/uploads-path';

@Global()
@Module({
  imports: [
    MulterModule.register({
      storage: diskStorage({
        destination: (_req, _file, cb) => cb(null, UPLOADS_DIR), // абсолютный путь
        filename: (_req, file, cb) =>
          cb(null, `${uuidv4()}${extname(file.originalname)}`),
      }),
    }),
  ],
  controllers: [UploadsController],
  providers: [UploadsService],
  exports: [MulterModule],
})
export class UploadsModule {}

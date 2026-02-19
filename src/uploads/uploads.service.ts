import { Injectable } from '@nestjs/common';
import { join } from 'path';

@Injectable()
export class UploadsService {
  private readonly uploadsPath = join(__dirname, '..', 'uploads');

  saveFile(file: Express.Multer.File): string {
    console.log(file.fieldname);
    return file.filename; // или file.path, если нужен полный путь
  }
}

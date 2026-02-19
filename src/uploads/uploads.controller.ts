import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadsService } from './uploads.service';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @UseInterceptors(FileInterceptor('pictures')) // <-- имя поля формы ДОЛЖНО быть 'pictures'
  @Post()
  upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) return { error: 'Файл не выбран' };
    const fileName = this.uploadsService.saveFile(file);
    return {
      message: 'Файл успешно загружен',
      fileName,
      url: `/uploads/${fileName}`,
    };
  }
}
